const express = require('express');
const router = express.Router();
// Import the users router we just created.
const usersRoutes = require('./users.routes');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running smoothly' });
});

// Each module mounts its router here:
router.use('/auth', require('./auth.routes'));
// router.use('/users', require('./users.routes'));
// router.use('/stations', require('./stations.routes'));
// router.use('/bikes', require('./bikes.routes'));
router.use('/rentals', require('./rentals.routes'));
// router.use('/', require('./reports.routes'));

// TEMPORARY test routes for the auth middleware — delete once /users/me exists (Task 3)
router.get('/test/me', authenticate, (req, res) => res.json(req.user));
router.get('/test/admin', authenticate, authorize('admin'), (req, res) => res.json({ ok: true }));
// Mount usersRoutes at /users so its routes become /users/me, /users/me/stats, etc.
router.use('/users', usersRoutes);
module.exports = router;
