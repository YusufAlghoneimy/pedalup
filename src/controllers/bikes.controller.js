const bikesService = require('../services/bikes.service');

// POST /api/bikes/:id/unlock
async function unlock(req, res) {
  const { qr_payload: qrPayload } = req.body || {};
  const result = await bikesService.unlockAndStartTrip(req.params.id, req.user.id, qrPayload);
  res.status(201).json(result);
}

module.exports = { unlock };