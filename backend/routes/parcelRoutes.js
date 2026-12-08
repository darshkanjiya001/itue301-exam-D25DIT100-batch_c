const express = require('express');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

function generateTrackingId() {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `SP-${Date.now()}-${random}`;
}

// POST /api/v1/parcels
router.post('/', authGuard, validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Origin hub not found' });
    }
    if (!hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Selected origin hub is not operational' });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge,
    });

    const populated = await Parcel.findById(parcel._id).populate('originHubId', 'name code city isOperational');

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: req.user.email,
    });

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/parcels/my
router.get('/my', authGuard, async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .populate('originHubId', 'name code city isOperational')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: parcels });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/parcels (Agent: list all parcels)
router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .populate('originHubId', 'name code city isOperational')
      .populate('customerId', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: parcels });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: you can only cancel your own parcel' });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    const populated = await Parcel.findById(parcel._id).populate('originHubId', 'name code city isOperational');
    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/status
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextIndex = STATUS_FLOW.indexOf(status);

    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${status}'`,
      });
    }

    parcel.status = status;
    await parcel.save();

    const populated = await Parcel.findById(parcel._id)
      .populate('originHubId', 'name code city isOperational')
      .populate('customerId', 'name email');

    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
