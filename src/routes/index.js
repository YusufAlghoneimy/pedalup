const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');

router.use('/auth', require('./auth.routes'));

// TEMPORARY test routes for Task 2 — delete once Task 3 adds /users/me
router.get('/test/me', authenticate, (req, res) => res.json(req.user));
router.get('/test/admin', authenticate, authorize('admin'), (req, res) => res.json({ ok: true }));

module.exports = router;
