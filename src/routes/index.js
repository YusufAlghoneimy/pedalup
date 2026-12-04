const express = require('express');
const router = express.Router();
const usersRoutes = require('./users.routes');

router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running smoothly' });
});

// Authentication routes
router.use('/auth', require('./auth.routes'));

// User routes
router.use('/users', usersRoutes);

// Stations routes
router.use('/stations', require('./stations.routes'));

// Bikes routes
router.use('/bikes', require('./bikes.routes'));

// Rentals routes
router.use('/rentals', require('./rentals.routes'));

// Reports routes
router.use('/', require('./reports.routes'));

// Admin routes
router.use('/admin', require('./admin.routes'));

module.exports = router;
