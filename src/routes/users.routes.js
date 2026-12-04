// Import Express so we can create a modular router instance.
const express = require('express');

// Import the authenticate middleware to verify JWT tokens on protected routes.
const { authenticate } = require('../middleware/auth');

// Import the users controller functions that handle each endpoint's request/response.
const usersController = require('../controllers/users.controller');

// Create a new router object to group /users sub-routes.
const router = express.Router();

// Register GET /me: runs authenticate first, then calls usersController.getMe.
router.get('/me', authenticate, usersController.getMe);

// Register PATCH /me: runs authenticate first, then calls usersController.patchMe.
router.patch('/me', authenticate, usersController.patchMe);

// Register GET /me/stats: runs authenticate first, then calls usersController.getMeStats.
router.get('/me/stats', authenticate, usersController.getMeStats);

// Export the router so src/routes/index.js can mount it under /users.
module.exports = router;