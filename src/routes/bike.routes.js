
const express = require('express');
const bikeController = require('../controllers/bike.controller');

const router = express.Router();

router.get('/', bikeController.getAllBikes);
router.get('/scan/:qrCode', bikeController.scanBike);
router.get('/:id', bikeController.getBikeById);
router.post('/', bikeController.createBike);
router.patch('/:id/status', bikeController.updateBikeStatus);
router.get('/:id/qr', bikeController.getBikeQRCode);

module.exports = router;
