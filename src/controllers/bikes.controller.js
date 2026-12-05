const bikesService = require('../services/bikes.service');

// POST /api/bikes/:id/unlock (already written by your team)
async function unlock(req, res) {
  const { qr_payload: qrPayload } = req.body || {};
  const result = await bikesService.unlockAndStartTrip(req.params.id, req.user.id, qrPayload);
  res.status(201).json(result);
}

// GET /api/bikes/:id/lock-status (device)
async function lockStatus(req, res) {
  const result = await bikesService.getLockStatus(req.params.id);
  res.json(result);
}

// POST /api/bikes/:id/location (device)
async function updateLocation(req, res) {
  const result = await bikesService.updateLocation(req.params.id, req.body);
  res.json(result);
}

// GET /api/bikes/:id/location (rider app)
async function getLocation(req, res) {
  const result = await bikesService.getLocation(req.params.id);
  res.json(result);
}

module.exports = { unlock, lockStatus, updateLocation, getLocation };