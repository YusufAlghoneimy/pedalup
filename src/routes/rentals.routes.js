const router = require('express').Router();
const ctrl = require('../controllers/rentals.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/:id/end', authenticate, authorize('rider'), ctrl.end);         // return bike, lock, CO2 + kcal
router.get('/history', authenticate, authorize('rider'), ctrl.history);      // my past rides

module.exports = router;
