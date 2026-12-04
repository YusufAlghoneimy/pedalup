// Import the users service layer containing database queries and stats logic.
const usersService = require('../services/users.service');

// Controller for GET /users/me: fetches the logged-in user's profile.
async function getMe(req, res, next) {
  // Wrap in try/catch so unexpected errors are forwarded to the Express error handler.
  try {
    // Query the database for the user whose ID and role came from the verified JWT.
    // The role matters: admin 1 and rider 1 are different people in different tables.
    const user = await usersService.getProfile(req.user.id, req.user.role);

    // If no user row was found, return a 404 Not Found JSON response.
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return 200 OK with the user's profile data.
    return res.status(200).json(user);

    // Pass any thrown error to Express's error-handling middleware via next(err).
  } catch (err) {
    next(err);
  }
}

// Controller for PATCH /users/me: partially updates allowed profile fields.
async function patchMe(req, res, next) {
  // Wrap in try/catch to forward unexpected errors to errorHandler.js.
  try {
    // Whitelist safe columns that a user is allowed to update on their own profile.
    const allowedFields = ['name', 'phone'];

    // A request with no body leaves req.body undefined, so fall back to an empty object.
    const body = req.body || {};

    // Longest value each field may have (the database columns are VARCHAR(100) and VARCHAR(20)).
    const maxLength = { name: 100, phone: 20 };

    // Build a clean object containing only valid fields present in the request body.
    const updates = {};

    // Loop through each allowed field name.
    for (const field of allowedFields) {
      // Check if the client sent a defined value for this field in req.body.
      if (body[field] !== undefined) {
        // Reject anything that is not text of a sensible length with 400 Bad Request.
        if (typeof body[field] !== 'string' || body[field].trim() === '' || body[field].length > maxLength[field]) {
          return res.status(400).json({ error: `${field} must be text of 1 to ${maxLength[field]} characters` });
        }
        // Copy the value into the updates object.
        updates[field] = body[field].trim();
      }
    }

    // Reject the request with 400 Bad Request if no allowed fields were provided.
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Provide at least one valid field to update' });
    }

    // Update the user in the database and get back the updated row.
    const updated = await usersService.updateProfile(req.user.id, updates);

    // If the user ID doesn't exist in the database, return 404 Not Found.
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return 200 OK with the updated profile object.
    return res.status(200).json(updated);

    // Forward any database or runtime errors to the error middleware.
  } catch (err) {
    next(err);
  }
}

// Controller for GET /users/me/stats: returns total km, CO2 saved, and kcal burned.
async function getMeStats(req, res, next) {
  // Wrap in try/catch to handle errors cleanly.
  try {
    // Fetch aggregated ride metrics for the authenticated user.
    const stats = await usersService.getStats(req.user.id);

    // Return 200 OK with the calculated stats payload.
    return res.status(200).json(stats);

    // Forward any errors to Express error-handling middleware.
  } catch (err) {
    next(err);
  }
}

// Export all three controller handlers for users.routes.js.
module.exports = { getMe, patchMe, getMeStats };