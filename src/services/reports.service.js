const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

// POST /reports: a rider reports a damaged bike or station (US-018).
// A rider always reports as themselves; an admin may file a report on behalf of a rider.
async function create(body = {}, user = {}) {
  const { description, bike_id, station_id, session_id, photo_url } = body;
  const rider_id = user.role === 'rider' ? user.id : body.rider_id;
  if (!Number.isInteger(Number(rider_id)) || rider_id == null || rider_id === '')
    throw new HttpError(400, 'rider_id is required');
  if (typeof description !== 'string' || !description.trim())
    throw new HttpError(400, 'description is required');
  if (bike_id == null && station_id == null)
    throw new HttpError(400, 'Provide bike_id or station_id');

  const rider = await pool.query('SELECT 1 FROM riders WHERE rider_id = $1', [rider_id]);
  if (rider.rowCount === 0) throw new HttpError(404, 'Rider not found');

  // Take the next id first so reference_number can be CMP-0005, CMP-0006, ...
  const { rows } = await pool.query(
    `WITH n AS (SELECT nextval(pg_get_serial_sequence('complaints', 'complaint_id'))::int AS id)
     INSERT INTO complaints
       (complaint_id, rider_id, bike_id, station_id, session_id,
        reference_number, description, photo_url)
     SELECT n.id, $1::int, $2::int, $3::int, $4::int,
            'CMP-' || lpad(n.id::text, 4, '0'), $5::text, $6::text
     FROM n
     RETURNING *`,
    [rider_id, bike_id ?? null, station_id ?? null, session_id ?? null,
     description.trim(), photo_url ?? null]
  );
  return rows[0]; // a wrong bike_id/station_id/session_id gives 400 via errorHandler (23503)
}

// GET /reports (admin): optional ?status=open
async function list(status) {
  if (status && !STATUSES.includes(status))
    throw new HttpError(400, `status must be one of: ${STATUSES.join(', ')}`);

  const { rows } = await pool.query(
    `SELECT c.complaint_id, c.reference_number, c.description, c.photo_url,
            c.status, c.time_stamp, c.closed_at,
            c.rider_id, r.giu_email AS rider_email,
            c.bike_id, b.qr_code AS bike_qr,
            c.station_id, s.station_name
     FROM complaints c
     JOIN riders r        ON r.rider_id = c.rider_id
     LEFT JOIN bikes b    ON b.bike_id = c.bike_id
     LEFT JOIN stations s ON s.station_id = c.station_id
     WHERE ($1::text IS NULL OR c.status = $1)
     ORDER BY c.time_stamp DESC`,
    [status || null]
  );
  return rows;
}

// ---- Admin: fleet statistics (Reports & Admin are one module in the brief) ----

// GET /admin/stats: fleet statistics
async function getStats() {
  const [bikes, stations, sessions, complaints, revenue, riders, perDay] = await Promise.all([
    pool.query(`SELECT bike_status, COUNT(*)::int AS n FROM bikes GROUP BY bike_status`),
    pool.query(`SELECT COUNT(*)::int AS total,
                       COALESCE(SUM(total_docks), 0)::int AS docks
                FROM stations`),
    pool.query(`SELECT COUNT(*)::int AS total,
                   COUNT(*) FILTER (WHERE session_status = 'active')::int AS active,
                   COUNT(*) FILTER (WHERE session_status = 'completed')::int AS completed
            FROM sessions`),
    pool.query(`SELECT status, COUNT(*)::int AS n FROM complaints GROUP BY status`),
    pool.query(`SELECT COALESCE(SUM(amount), 0)::float AS total
                FROM payments
                WHERE payment_status = 'paid'`),
    pool.query(`SELECT COUNT(*)::int AS total FROM riders`),
    // Rides started on each of the last 7 days, today last. Days with no rides count as 0.
    pool.query(`SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COUNT(s.session_id)::int AS rides
                FROM generate_series(current_date - 6, current_date, interval '1 day') AS d(day)
                LEFT JOIN sessions s ON s.start_time::date = d.day::date
                GROUP BY d.day
                ORDER BY d.day`),
  ]);

  // Turns [{bike_status:'available', n:5}, ...] into { available: 5, ... }
  const toObject = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r.n]));
  const bikesByStatus = toObject(bikes.rows, 'bike_status');

  return {
    bikes: {
      total: Object.values(bikesByStatus).reduce((a, b) => a + b, 0),
      by_status: bikesByStatus,
    },
    stations: stations.rows[0],
    rides: sessions.rows[0],
    complaints: toObject(complaints.rows, 'status'),
    revenue_total: revenue.rows[0].total,
    riders: riders.rows[0].total,
    rides_per_day: perDay.rows,
  };
}

module.exports = { create, list, getStats };
