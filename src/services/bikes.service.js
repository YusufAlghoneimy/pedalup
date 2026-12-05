const pool = require('../config/db');
const HttpError = require('../utils/httpError');

// US-006: scan the QR code, unlock the bike and start the ride (one transaction)
async function unlockAndStartTrip(bikeId, riderId, qrPayload) {
  if (!qrPayload) throw new HttpError(400, 'qr_payload is required');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the bike row so two riders cannot take it at the same time
    const bike = (await client.query(
      'SELECT * FROM bikes WHERE bike_id = $1 FOR UPDATE', [bikeId])).rows[0];
    if (!bike) throw new HttpError(404, 'Bike not found');

    if (bike.qr_code !== qrPayload) throw new HttpError(400, 'Invalid QR code');
    if (bike.bike_status !== 'available') throw new HttpError(409, `Bike is ${bike.bike_status}`);

    const block = await client.query(
      `SELECT 1 FROM blocks
        WHERE rider_id = $1 AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())`,
      [riderId]);
    if (block.rowCount) throw new HttpError(403, 'Your account is blocked');

    const active = await client.query(
      `SELECT 1 FROM sessions WHERE rider_id = $1 AND session_status = 'active'`, [riderId]);
    if (active.rowCount) throw new HttpError(409, 'You already have an active rental');

    // The start station is the station of the dock the bike is in
    const dock = (await client.query(
      'SELECT dock_id, station_id FROM docks WHERE dock_id = $1', [bike.dock_id])).rows[0];
    if (!dock) throw new HttpError(409, 'Bike is not docked at a station');

    // Newest price rule that is already in effect
    const pricing = (await client.query(
      `SELECT pricing_rule_id FROM pricing_rules
        WHERE effective_start_date <= now()
        ORDER BY effective_start_date DESC LIMIT 1`)).rows[0];
    if (!pricing) throw new Error('No pricing rule is in effect');

    await client.query(
      `UPDATE bikes SET bike_status = 'in_use', lock_state = 'UNLOCKED', dock_id = NULL
        WHERE bike_id = $1`, [bikeId]);

    // Free the dock
    await client.query(`UPDATE docks SET dock_status = 'available' WHERE dock_id = $1`, [dock.dock_id]);
    await client.query(
      'UPDATE stations SET docks_available = docks_available + 1 WHERE station_id = $1',
      [dock.station_id]);

    const session = (await client.query(
      `INSERT INTO sessions (rider_id, bike_id, start_station_id, pricing_rule_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [riderId, bikeId, dock.station_id, pricing.pricing_rule_id])).rows[0];

    await client.query('COMMIT');
    return { rental: session, lock: { command: 'UNLOCK' } };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Helper: checks that a value is a real number
const isNum = (v) => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));

// GET /api/bikes/:id/lock-status (device checks if it should lock or unlock)
async function getLockStatus(bikeId) {
  const { rows } = await pool.query(
    `SELECT bike_id, lock_state, bike_status
     FROM bikes
     WHERE bike_id = $1`,
    [bikeId]
  );

  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  return rows[0];
}

// POST /api/bikes/:id/location (device sends its current GPS coordinates)
// Accepts { latitude, longitude } or the brief's shorter { lat, lng }.
async function updateLocation(bikeId, { latitude, longitude, lat: latShort, lng: lngShort } = {}) {
  if (latitude === undefined) latitude = latShort;
  if (longitude === undefined) longitude = lngShort;

  if (!isNum(latitude) || !isNum(longitude)) {
    throw new HttpError(400, 'latitude and longitude must be valid numbers');
  }

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (lat < -90 || lat > 90) {
    throw new HttpError(400, 'latitude must be between -90 and 90');
  }
  if (lng < -180 || lng > 180) {
    throw new HttpError(400, 'longitude must be between -180 and 180');
  }

  const { rows } = await pool.query(
    `UPDATE bikes
     SET latitude = $2, longitude = $3, last_location_at = NOW()
     WHERE bike_id = $1
     RETURNING bike_id, latitude::float, longitude::float, last_location_at`,
    [bikeId, lat, lng]
  );

  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  return rows[0];
}

// GET /api/bikes/:id/location (rider app checks where the bike is right now)
async function getLocation(bikeId) {
  const { rows } = await pool.query(
    `SELECT bike_id, bike_status, latitude::float, longitude::float, last_location_at
     FROM bikes
     WHERE bike_id = $1`,
    [bikeId]
  );

  if (!rows[0]) throw new HttpError(404, 'Bike not found');
  return rows[0];
}

module.exports = { unlockAndStartTrip, getLockStatus, updateLocation, getLocation };