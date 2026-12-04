const express = require('express');
const ctrl = require('../controllers/bikes.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/:id/unlock', authenticate, authorize('rider'), ctrl.unlock);

module.exports = router;