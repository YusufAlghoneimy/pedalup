const rentalService = require('../services/rentals.service');

async function end(req, res) {
  const result = await rentalService.endRide(Number(req.params.id), req.user.id, req.body);
  res.json(result);
}

async function active(req, res) {
  res.json(await rentalService.active(req.user.id));
}

async function history(req, res) {
  res.json(await rentalService.history(req.user.id));
}

module.exports = { end, active, history };
