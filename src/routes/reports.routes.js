const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/reports', authenticate, ctrl.create);                   // any logged-in user (brief: JWT)
router.get('/reports', authenticate, authorize('admin'), ctrl.list);
router.get('/admin/stats', authenticate, authorize('admin'), ctrl.stats); // fleet statistics

module.exports = router;