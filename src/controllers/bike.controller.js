
const bikeService = require('../services/bike.service');

// GET /api/bikes

async function getAllBikes(req, res, next) {
  try {
    const bikes = await bikeService.getAllBikes(req.query);
    res.json(bikes);
  } catch (error) {
    next(error);
  }
}


// GET /api/bikes/:id
async function getBikeById(req, res, next) {
  try {
    const bike = await bikeService.getBikeById(req.params.id);
    res.json(bike);
  } catch (error) {
    next(error);
  }
}

// POST /api/bikes
async function createBike(req, res, next) {
  try {
    const result = await bikeService.createBike(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/bikes/:id/status
async function updateBikeStatus(req, res, next) {
  try {
    const bike = await bikeService.updateBikeStatus(
      req.params.id,
      req.body.status
    );
    res.json(bike);
  } catch (error) {
    next(error);
  }
}

// GET /api/bikes/:id/qr
async function getBikeQRCode(req, res, next) {
  try {
    const qr = await bikeService.getBikeQRCode(req.params.id);
    res.json(qr);
  } catch (error) {
    next(error);
  }
}
// GET /api/bikes/scan/:qrCode
async function scanBike(req, res, next) {
  try {
    const bike = await bikeService.getBikeByQRCode(req.params.qrCode);
    res.json(bike);
  } catch (error) {
    next(error);
  }
}
module.exports = {
  getAllBikes,
  getBikeById,
  createBike,
  updateBikeStatus,
  getBikeQRCode,
  scanBike,
};
