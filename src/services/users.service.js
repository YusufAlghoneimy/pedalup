// Load the database connection helper from `config/db.js`.
const db = require('../config/db');

// Fetch one user's profile by their numeric `userId`.
async function getProfile(userId) {
  // Run a SQL SELECT query. `$1` is a placeholder safely replaced by `[userId]`
  // so malicious input cannot inject SQL commands. `{ rows }` grabs the returned rows array.
  const { rows } = await db.query(
    `SELECT rider_id, giu_email, email_verified, referral_code
FROM riders
WHERE rider_id = $1`,
    [userId]
  );

  // Return the first matching row, or `null` if the array is empty.
  return rows[0] || null;
}

// Update only the fields inside `updates` for `userId`.
async function updateProfile(userId, updates) {
  // Get an array of field names from `updates`, e.g. ['name', 'phone'].
  const keys = Object.keys(updates);

  // Turn each key into a SQL assignment like "name = $2", "phone = $3"
  // (idx starts at 0, so `idx + 2` gives $2, $3... because `$1` is `userId`).
  // `.join(', ')` glues them together with commas.
  const setClause = keys.map((key, idx) => `${key} = $${idx + 2}`).join(', ');

  // Build the parameter array for SQL: `$1` is `userId`, followed by each value in `updates`.
  const values = [userId, ...keys.map((k) => updates[k])];

  // Run the SQL UPDATE and use `RETURNING` so Postgres sends back the updated row right away.
  const { rows } = await db.query(
    `UPDATE riders
     SET ${setClause}
     WHERE rider_id = $1
     RETURNING rider_id, giu_email, email_verified, referral_code`,
    values
  );

  // Return the updated row, or `null` if no row matched `userId`.
  return rows[0] || null;
}

// Calculate total distance (km), CO2 saved (kg), and calories burned (kcal) for `userId`.
async function getStats(userId) {
  // Sum `distance_km` for completed rentals belonging to `userId`.
  // `COALESCE(..., 0)` ensures we get `0` instead of `null` if the user has 0 completed rides.
  const { rows } = await db.query(
    `SELECT COALESCE(SUM(distance_km), 0) AS total_km
     FROM sessions
     WHERE rider_id = $1 AND session_status = 'completed'`,
    [userId]
  );

  // Convert `rows[0].total_km` into a JavaScript number and store it in `totalKm`.
  const totalKm = Number(rows[0].total_km);

  // Multiply distance by an example CO2 savings factor (0.15 kg/km),
  // round to 2 decimal places with `.toFixed(2)`, and convert back to a Number.
  const co2Kg = Number((totalKm * 0.15).toFixed(2));

  // Multiply distance by an example calorie factor (35 kcal/km),
  // round to 1 decimal place, and convert back to a Number.
  const kcal = Number((totalKm * 35).toFixed(1));

  // Return a clean JSON-friendly object with all three metrics.
  return {
    total_km: Number(totalKm.toFixed(2)),
    co2_kg: co2Kg,
    kcal,
  };
}

// Export the three service functions so `users.controller.js` can call them.
module.exports = { getProfile, updateProfile, getStats };