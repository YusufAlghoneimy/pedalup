const bikesService = require('../services/bikes.service');

// POST /api/bikes/:id/unlock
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

// ---- Task 5: bike management and QR codes ----

// GET /api/bikes
async function getAllBikes(req, res, next) {
  try {
    const bikes = await bikesService.getAllBikes(req.query);
    res.json(bikes);
  } catch (error) {
    next(error);
  }
}

// GET /api/bikes/:id
async function getBikeById(req, res, next) {
  try {
    const bike = await bikesService.getBikeById(req.params.id);
    res.json(bike);
  } catch (error) {
    next(error);
  }
}

// POST /api/bikes
async function createBike(req, res, next) {
  try {
    const result = await bikesService.createBike(req.body || {});
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/bikes/:id/status
async function updateBikeStatus(req, res, next) {
  try {
    const bike = await bikesService.updateBikeStatus(
      req.params.id,
      (req.body || {}).status
    );
    res.json(bike);
  } catch (error) {
    next(error);
  }
}

// GET /api/bikes/:id/qr
async function getBikeQRCode(req, res, next) {
  try {
    const qr = await bikesService.getBikeQRCode(req.params.id);
    res.json(qr);
  } catch (error) {
    next(error);
  }
}

// GET /api/bikes/scan/:qrCode
async function scanBike(req, res, next) {
  try {
    const bike = await bikesService.getBikeByQRCode(req.params.qrCode);
    res.json(bike);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  unlock, lockStatus, updateLocation, getLocation,
  getAllBikes, getBikeById, createBike, updateBikeStatus, getBikeQRCode, scanBike,
};