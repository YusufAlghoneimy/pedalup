const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

// The pool itself is exported: pool.query() for single queries,
// pool.connect() for transactions (BEGIN ... COMMIT).
module.exports = pool;
