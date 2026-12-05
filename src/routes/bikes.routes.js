const express = require('express');
const ctrl = require('../controllers/bikes.controller');
const { authenticate, authorize } = require('../middleware/auth');
const deviceAuth = require('../middleware/deviceAuth');

const router = express.Router();

router.post('/:id/unlock', authenticate, authorize('rider'), ctrl.unlock);

// Device endpoints (protected by x-device-key header)
router.get('/:id/lock-status', deviceAuth, ctrl.lockStatus);
router.post('/:id/location', deviceAuth, ctrl.updateLocation);

// Rider app endpoint (protected by JWT)
router.get('/:id/location', authenticate, ctrl.getLocation);

module.exports = router;