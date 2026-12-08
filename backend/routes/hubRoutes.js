const express = require('express');
const NodeCache = require('node-cache');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const HUBS_CACHE_KEY = 'hubs:all';

// GET /api/v1/hubs
router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.json({ success: true, data: cachedHubs });
    }

    const hubs = await Hub.find().sort({ name: 1 });
    cache.set(HUBS_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');
    res.json({ success: true, data: hubs });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/hubs/:id
router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.city !== undefined) updates.city = req.body.city;
    if (req.body.isOperational !== undefined) updates.isOperational = req.body.isOperational;

    const hub = await Hub.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found' });
    }

    cache.del(HUBS_CACHE_KEY);
    res.json({ success: true, data: hub });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
