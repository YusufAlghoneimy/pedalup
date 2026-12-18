const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { distanceKm, rideImpact } = require('../utils/sustainability');

// POST /api/rentals/:id/end  { "end_station_id": 1, "distance_km": 2.4 (optional, from GPS) }
// The mirror of unlock: one transaction that closes the ride and docks + locks the bike.
async function endRide(sessionId, riderId, { end_station_id, distance_km } = {}) {
  if (!end_station_id) throw new HttpError(400, 'end_station_id is required');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ride = (await client.query(
      `SELECT s.*, st.latitude AS start_lat, st.longitude AS start_lng
       FROM sessions s JOIN stations st ON st.station_id = s.start_station_id
       WHERE s.session_id = $1 FOR UPDATE OF s`, [sessionId])).rows[0];
    if (!ride || ride.rider_id !== riderId) throw new HttpError(404, 'Rental not found');
    if (ride.session_status !== 'active') throw new HttpError(409, 'This ride has already ended');

    const station = (await client.query(
      'SELECT * FROM stations WHERE station_id = $1 FOR UPDATE', [end_station_id])).rows[0];
    if (!station) throw new HttpError(404, 'Station not found');

    const dock = (await client.query(
      `SELECT d.dock_id FROM docks d
       WHERE d.station_id = $1 AND d.dock_status = 'available'
         AND NOT EXISTS (SELECT 1 FROM bikes b WHERE b.dock_id = d.dock_id)
       ORDER BY d.dock_id LIMIT 1`, [end_station_id])).rows[0];
    if (!dock) throw new HttpError(409, 'Station is full, try another station');

    // distance from the bike's GPS if sent, otherwise straight line between the two stations
    const km = distance_km != null ? Number(distance_km)
      : distanceKm(Number(ride.start_lat), Number(ride.start_lng), Number(station.latitude), Number(station.longitude));
    if (!(km >= 0)) throw new HttpError(400, 'distance_km must be a positive number');
    const impact = rideImpact(km);

    const session = (await client.query(
      `UPDATE sessions
       SET end_time = NOW(), end_station_id = $2, session_status = 'completed',
           distance_km = $3, co2_saved_g = $4, calories_burned = $5
       WHERE session_id = $1
       RETURNING session_id, rider_id, bike_id, start_station_id, end_station_id, start_time, end_time,
                 session_status, distance_km::float, co2_saved_g::float, calories_burned::float,
                 ROUND(EXTRACT(EPOCH FROM (end_time - start_time)) / 60)::int AS duration_minutes`,
      [sessionId, end_station_id, impact.distance_km, impact.co2_saved_g, impact.calories_burned])).rows[0];

    // put the bike in the free dock and lock it
    await client.query(
      `UPDATE bikes SET bike_status = 'available', lock_state = 'LOCKED', dock_id = $2,
                        latitude = $3, longitude = $4, last_location_at = NOW()
       WHERE bike_id = $1`,
      [ride.bike_id, dock.dock_id, station.latitude, station.longitude]);
    await client.query(`UPDATE docks SET dock_status = 'occupied' WHERE dock_id = $1`, [dock.dock_id]);
    await client.query(
      'UPDATE stations SET docks_available = docks_available - 1 WHERE station_id = $1', [end_station_id]);

    await client.query('COMMIT');
    return { rental: session, lock: { command: 'LOCK' } };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// GET /api/rentals/active: the rider's ride that is still going, or null when there is none
async function active(riderId) {
  const { rows } = await pool.query(
    `SELECT s.session_id, s.bike_id, s.start_station_id, st.station_name AS start_station, s.start_time
     FROM sessions s
     JOIN stations st ON st.station_id = s.start_station_id
     WHERE s.rider_id = $1 AND s.session_status = 'active'
     ORDER BY s.start_time DESC
     LIMIT 1`, [riderId]);
  return rows[0] || null;
}

// GET /api/rentals/history: the rider's own rides, newest first
async function history(riderId) {
  const { rows } = await pool.query(
    `SELECT s.session_id, s.bike_id, s.session_status,
            st1.station_name AS start_station, st2.station_name AS end_station,
            s.start_time, s.end_time,
            ROUND(EXTRACT(EPOCH FROM (s.end_time - s.start_time)) / 60)::int AS duration_minutes,
            s.distance_km::float, s.co2_saved_g::float, s.calories_burned::float
     FROM sessions s
     JOIN stations st1 ON st1.station_id = s.start_station_id
     LEFT JOIN stations st2 ON st2.station_id = s.end_station_id
     WHERE s.rider_id = $1
     ORDER BY s.start_time DESC`, [riderId]);
  return rows;
}

module.exports = { endRide, active, history };
