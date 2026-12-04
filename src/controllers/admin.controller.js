const service = require('../services/admin.service');

// GET /api/admin/stats
async function stats(req, res, next) {
  try {
    res.json(await service.getStats());
  } catch (err) {
    next(err);
  }
}

module.exports = { stats };