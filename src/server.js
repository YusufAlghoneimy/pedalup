require('dotenv').config();
const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 3000;
pool.query('SELECT NOW()') // fail fast if the database is unreachable
  .then(() => app.listen(PORT, () => console.log(`API on :${PORT}`)))
  .catch((err) => { console.error('DB connection failed:', err.message); process.exit(1); });
