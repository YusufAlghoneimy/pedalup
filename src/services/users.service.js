// Load the database connection helper from `config/db.js`.
const db = require('../config/db');

// Fetch one user's profile by their numeric `userId` and their `role` from the token.
async function getProfile(userId, role) {
  // Admins live in their own table, so admin 1 must not be looked up as rider 1.
  if (role === 'admin') {
    const { rows } = await db.query(
      `SELECT admin_id, admin_email, 'admin' AS role
FROM admins
WHERE admin_id = $1`,
      [userId]
    );
    return rows[0] || null;
  }

  // Run a SQL SELECT query. `$1` is a placeholder safely replaced by `[userId]`
  // so malicious input cannot inject SQL commands. `{ rows }` grabs the returned rows array.
  const { rows } = await db.query(
    `SELECT rider_id, giu_email, full_name, phone, email_verified, referral_code, 'rider' AS role
FROM riders
WHERE rider_id = $1`,
    [userId]
  );

  // Return the first matching row, or `null` if the array is empty.
  return rows[0] || null;
}

// The API field `name` is stored in the `full_name` column; `phone` keeps its name.
const COLUMNS = { name: 'full_name', phone: 'phone' };

// Update only the fields inside `updates` for `userId`.
async function updateProfile(userId, updates) {
  // Get an array of field names from `updates`, e.g. ['name', 'phone'].
  const keys = Object.keys(updates);

  // Turn each key into a SQL assignment like "full_name = $2", "phone = $3"
  // (idx starts at 0, so `idx + 2` gives $2, $3... because `$1` is `userId`).
  // Column names come from COLUMNS, never from the request, so they are safe to put in the SQL.
  // `.join(', ')` glues them together with commas.
  const setClause = keys.map((key, idx) => `${COLUMNS[key]} = $${idx + 2}`).join(', ');

  // Build the parameter array for SQL: `$1` is `userId`, followed by each value in `updates`.
  const values = [userId, ...keys.map((k) => updates[k])];

  // Run the SQL UPDATE and use `RETURNING` so Postgres sends back the updated row right away.
  const { rows } = await db.query(
    `UPDATE riders
     SET ${setClause}
     WHERE rider_id = $1
     RETURNING rider_id, giu_email, full_name, phone, email_verified, referral_code`,
    values
  );

  // Return the updated row, or `null` if no row matched `userId`.
  return rows[0] || null;
}

// Calculate total distance (km), CO2 saved (kg), and calories burned (kcal) for `userId`.
// Ending a ride (POST /rentals/:id/end) already stores each ride's distance, CO2 and calories,
// so the totals are sums of those stored values. This keeps the totals equal to the ride history.
async function getStats(userId) {
  // Sum the three stored values for completed rides belonging to `userId`.
  // `COALESCE(..., 0)` ensures we get `0` instead of `null` if the user has 0 completed rides.
  const { rows } = await db.query(
    `SELECT COALESCE(SUM(distance_km), 0)     AS total_km,
            COALESCE(SUM(co2_saved_g), 0)     AS total_co2_g,
            COALESCE(SUM(calories_burned), 0) AS total_kcal
     FROM sessions
     WHERE rider_id = $1 AND session_status = 'completed'`,
    [userId]
  );

  // Convert `rows[0].total_km` into a JavaScript number and store it in `totalKm`.
  const totalKm = Number(rows[0].total_km);

  // CO2 is stored in grams per ride; divide by 1000 for kg and round to 2 decimal places.
  const co2Kg = Number((Number(rows[0].total_co2_g) / 1000).toFixed(2));

  // Calories are stored per ride; round the total to 1 decimal place.
  const kcal = Number(Number(rows[0].total_kcal).toFixed(1));

  // Return a clean JSON-friendly object with all three metrics.
  return {
    total_km: Number(totalKm.toFixed(2)),
    co2_kg: co2Kg,
    kcal,
  };
}

// Export the three service functions so `users.controller.js` can call them.
module.exports = { getProfile, updateProfile, getStats };