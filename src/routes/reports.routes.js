const router = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/reports', authenticate, authorize('admin'), ctrl.create);
router.get('/reports', authenticate, authorize('admin'), ctrl.list);

module.exports = router;