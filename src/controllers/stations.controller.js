const service = require('../services/stations.service');

// GET /api/stations
async function list(req, res, next) {
  try {
    res.json(await service.list());
  } catch (err) {
    next(err);
  }
}

// POST /api/stations
async function create(req, res, next) {
  try {
    res.status(201).json(await service.create(req.body));
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create };