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

// Bike management and QR codes (Task 5)
router.get('/', authenticate, ctrl.getAllBikes);                                   // list, with filters
router.post('/', authenticate, authorize('admin'), ctrl.createBike);              // add a bike + QR code
router.get('/scan/:qrCode', authenticate, ctrl.scanBike);                         // which bike is this QR?
router.patch('/:id/status', authenticate, authorize('admin'), ctrl.updateBikeStatus); // maintenance / available
router.get('/:id/qr', authenticate, authorize('admin'), ctrl.getBikeQRCode);      // QR image to print
router.get('/:id', authenticate, ctrl.getBikeById);                               // one bike

module.exports = router;