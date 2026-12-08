function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId) {
    return res.status(400).json({ success: false, message: 'Origin hub is required' });
  }
  if (!destinationCity || typeof destinationCity !== 'string' || !destinationCity.trim()) {
    return res.status(400).json({ success: false, message: 'Destination city is required' });
  }

  const weight = Number(weightKg);
  if (Number.isNaN(weight) || weight < 0.1 || weight > 50) {
    return res.status(400).json({ success: false, message: 'Weight must be a number between 0.1 and 50 kg' });
  }

  if (serviceType && !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'Service type must be standard or express' });
  }

  req.body.weightKg = weight;
  req.body.serviceType = serviceType || 'standard';
  req.body.destinationCity = destinationCity.trim();
  next();
}

module.exports = validateParcel;
