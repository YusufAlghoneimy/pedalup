const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running smoothly' });
});

// Each module mounts its router here, for example:
// router.use('/auth', require('./auth.routes'));
// router.use('/users', require('./users.routes'));
// router.use('/stations', require('./stations.routes'));
// router.use('/bikes', require('./bikes.routes'));
// router.use('/rentals', require('./rentals.routes'));
// router.use('/', require('./reports.routes'));

module.exports = router;
