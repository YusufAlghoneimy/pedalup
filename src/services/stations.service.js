const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const TYPES = ['campus', 'hub'];

// GET /stations: every station with its number of free bikes
async function list() {
  const { rows } = await pool.query(`
    SELECT s.station_id, s.station_name, s.station_type,
           s.latitude, s.longitude, s.total_docks, s.docks_available,
           COUNT(b.bike_id) FILTER (WHERE b.bike_status = 'available')::int AS free_bikes
    FROM stations s
    LEFT JOIN docks d ON d.station_id = s.station_id
    LEFT JOIN bikes b ON b.dock_id = d.dock_id
    GROUP BY s.station_id
    ORDER BY s.station_name
  `);
  return rows;
}

const isNum = (v) => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v));

// POST /stations: creates the station AND its docks in one transaction
async function create({ station_name, station_type, latitude, longitude, total_docks } = {}) {
  const name = typeof station_name === 'string' ? station_name.trim() : '';
  if (!name) throw new HttpError(400, 'station_name is required');
  if (!TYPES.includes(station_type)) throw new HttpError(400, `station_type must be one of: ${TYPES.join(', ')}`);
  if (!isNum(latitude) || Number(latitude) < -90 || Number(latitude) > 90)
    throw new HttpError(400, 'latitude must be a number between -90 and 90');
  if (!isNum(longitude) || Number(longitude) < -180 || Number(longitude) > 180)
    throw new HttpError(400, 'longitude must be a number between -180 and 180');
  if (!isNum(total_docks) || !Number.isInteger(Number(total_docks)) || Number(total_docks) < 1)
    throw new HttpError(400, 'total_docks must be a whole number of at least 1');

  const docks = Number(total_docks);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO stations (station_name, station_type, latitude, longitude, total_docks, docks_available)
       VALUES ($1, $2, $3, $4, $5, $5) RETURNING *`,
      [name, station_type, latitude, longitude, docks]
    );
    const station = rows[0];
    await client.query(
      `INSERT INTO docks (station_id) SELECT $1::int FROM generate_series(1, $2::int)`,
      [station.station_id, docks]
    );
    await client.query('COMMIT');
    return { ...station, free_bikes: 0 };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err; // a duplicate name (23505) becomes a 409 in errorHandler
  } finally {
    client.release();
  }
}

module.exports = { list, create };