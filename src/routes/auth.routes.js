const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');

router.post('/register', ctrl.register); // public
router.post('/login', ctrl.login);       // public, returns the JWT

module.exports = router;
