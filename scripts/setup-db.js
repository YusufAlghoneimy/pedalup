// Fills an EMPTY database with our tables and seed data: runs schema/01 to 07 in order.
// Use it once for the deployed database (Task 8), with the address Neon gives you:
//   Command Prompt:  set "DATABASE_URL=<the Neon address>" && npm run db:setup
//   PowerShell:      $env:DATABASE_URL="<the Neon address>"; npm run db:setup
// It stops without changing anything if the tables already exist.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { connectionOptions } = require('../src/config/connection');

const FILES = [
  '01_create_tables.sql',
  '02_constraints_indexes.sql',
  '03_seed_data.sql',
  '04_milestone3_changes.sql',
  '05_test_accounts.sql',
  '06_seed_ride_metrics.sql',
  '07_campus_stations.sql',
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Set DATABASE_URL first.');
  // cloud databases (like Neon) only accept encrypted connections (src/config/connection.js)
  const client = new Client(connectionOptions(url));
  await client.connect();
  try {
    const { rows } = await client.query("SELECT to_regclass('public.bikes') AS bikes");
    if (rows[0].bikes) {
      console.log('The tables already exist, so nothing was changed.');
      return;
    }
    for (const file of FILES) {
      const sql = fs.readFileSync(path.join(__dirname, '..', 'schema', file), 'utf8');
      await client.query(sql);
      console.log(`Ran ${file}`);
    }
    console.log('Database ready. Test admin: admin@giu-uni.de / Admin12345');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
