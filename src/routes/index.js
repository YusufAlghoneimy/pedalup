
const express = require('express');
const bikeRoutes = require('./bike.routes');

const router = express.Router();

router.use('/bikes', bikeRoutes);

module.exports = router;
