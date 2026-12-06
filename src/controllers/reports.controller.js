const service = require('../services/reports.service');

// POST /api/reports
async function create(req, res, next) {
  try {
    res.status(201).json(await service.create(req.body, req.user));
  } catch (err) {
    next(err);
  }
}

// GET /api/reports
async function list(req, res, next) {
  try {
    res.json(await service.list(req.query.status));
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/stats
async function stats(req, res, next) {
  try {
    res.json(await service.getStats());
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, stats };
