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
  // The lock opens when it reads "unlock" and stays shut on "lock"
  return { ...rows[0], command: rows[0].lock_state === 'UNLOCKED' ? 'unlock' : 'lock' };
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

// ---------------------------------------------------------------------------
// Task 5: bike management and QR codes (Aley Shaheer)
// ---------------------------------------------------------------------------
const QRCode = require('qrcode');
const { randomUUID } = require('crypto');

// Every status a bike can have
const VALID_STATUSES = ['available', 'in_use', 'maintenance', 'out_of_service'];
// The statuses an admin may set by hand; 'in_use' is only ever set by unlocking a bike
const ADMIN_STATUSES = ['available', 'maintenance', 'out_of_service'];

// GET all bikes with optional filters (?status=, ?dock_id=, ?station_id=)
async function getAllBikes(filters = {}) {
  let query = `SELECT b.*, d.station_id
               FROM bikes b LEFT JOIN docks d ON d.dock_id = b.dock_id
               WHERE 1=1`;
  const values = [];

  if (filters.status) {
    if (!VALID_STATUSES.includes(filters.status)) {
      const error = new Error('Invalid bike status');
      error.statusCode = 400;
      throw error;
    }

    values.push(filters.status);
    query += ` AND b.bike_status = $${values.length}`;
  }

  if (filters.dock_id) {
    values.push(filters.dock_id);
    query += ` AND b.dock_id = $${values.length}`;
  }

  if (filters.station_id) {
    values.push(filters.station_id);
    query += ` AND d.station_id = $${values.length}`;
  }

  query += ' ORDER BY b.bike_id';

  const result = await pool.query(query, values);
  return result.rows;
}

// GET one bike by ID
async function getBikeById(bikeId) {
  const result = await pool.query(
    'SELECT * FROM bikes WHERE bike_id = $1',
    [bikeId]
  );

  if (result.rows.length === 0) {
    const error = new Error('Bike not found');
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

// CREATE bike, park it in a free dock and generate its QR code.
// The body names either a dock_id or a station_id (then the first free dock there is used).
// The QR code is stored in bikes.qr_code, the column the unlock endpoint checks.
async function createBike(data = {}) {
  if (!data.dock_id && !data.station_id) {
    throw new HttpError(400, 'Provide dock_id or station_id');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the dock so two admins cannot put two bikes into it at the same time
    const dock = (await client.query(
      `SELECT d.dock_id, d.station_id, d.dock_status, s.latitude, s.longitude
         FROM docks d JOIN stations s ON s.station_id = d.station_id
        WHERE ${data.dock_id ? 'd.dock_id = $1' : "d.station_id = $1 AND d.dock_status = 'available'"}
        ORDER BY d.dock_id
        LIMIT 1
        FOR UPDATE OF d`,
      [data.dock_id || data.station_id]
    )).rows[0];

    if (!dock) throw new HttpError(data.dock_id ? 404 : 409, data.dock_id ? 'Dock not found' : 'No free dock at this station');
    if (dock.dock_status !== 'available') throw new HttpError(409, 'Dock is not free');

    const qrCode = `PEDALUP-BIKE-${randomUUID()}`;
    const qrImage = await QRCode.toDataURL(qrCode);

    const bikeResult = await client.query(
      `INSERT INTO bikes (dock_id, qr_code, bike_status, latitude, longitude, last_location_at)
       VALUES ($1, $2, 'available', $3, $4, NOW())
       RETURNING *`,
      [dock.dock_id, qrCode, dock.latitude, dock.longitude]
    );

    // The dock is now taken, so the station has one free dock less
    await client.query(`UPDATE docks SET dock_status = 'occupied' WHERE dock_id = $1`, [dock.dock_id]);
    await client.query(
      'UPDATE stations SET docks_available = docks_available - 1 WHERE station_id = $1',
      [dock.station_id]
    );

    await client.query('COMMIT');

    return {
      bike: bikeResult.rows[0],
      qrImage,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// UPDATE bike status (admin: maintenance, out of service, or back to available)
async function updateBikeStatus(bikeId, status) {
  if (!ADMIN_STATUSES.includes(status)) {
    const error = new Error(`status must be one of: ${ADMIN_STATUSES.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const bike = await getBikeById(bikeId);

  // A bike on a ride is changed only by ending the ride, never by hand
  if (bike.bike_status === 'in_use') {
    throw new HttpError(409, 'Bike is on a ride; end the ride first');
  }
  // An available bike must stand in a dock, or nobody could unlock it
  if (status === 'available' && !bike.dock_id) {
    throw new HttpError(409, 'Bike is not docked');
  }

  const result = await pool.query(
    `UPDATE bikes
     SET bike_status = $1
     WHERE bike_id = $2
     RETURNING *`,
    [status, bikeId]
  );

  return result.rows[0];
}

// GET a bike's QR image
async function getBikeQRCode(bikeId) {
  const bike = await getBikeById(bikeId);
  const qrImage = await QRCode.toDataURL(bike.qr_code);

  return {
    bike_id: bike.bike_id,
    qr_code: bike.qr_code,
    qrImage,
  };
}

// FIND bike using scanned QR code
async function getBikeByQRCode(qrCode) {
  const result = await pool.query(
    'SELECT * FROM bikes WHERE qr_code = $1',
    [qrCode]
  );

  if (result.rows.length === 0) {
    const error = new Error('Bike not found for this QR code');
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

module.exports = {
  unlockAndStartTrip, getLockStatus, updateLocation, getLocation,
  getAllBikes, getBikeById, createBike, updateBikeStatus, getBikeQRCode, getBikeByQRCode,
};