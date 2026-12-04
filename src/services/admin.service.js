const pool = require('../config/db');

// GET /admin/stats: fleet statistics
async function getStats() {
  const [bikes, stations, sessions, complaints, revenue, riders] = await Promise.all([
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
  };
}

module.exports = { getStats };