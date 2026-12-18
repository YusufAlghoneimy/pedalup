const { Pool } = require('pg');
require('dotenv').config();
const { connectionOptions } = require('./connection');

const pool = new Pool({
  ...connectionOptions(process.env.DATABASE_URL),
  // a few connections are plenty, also on the deployed API (each copy of it opens its own)
  max: process.env.VERCEL ? 3 : 10,
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

// The pool itself is exported: pool.query() for single queries,
// pool.connect() for transactions (BEGIN ... COMMIT).
module.exports = pool;
