
const pool = require('../config/db');
const QRCode = require('qrcode');
const { randomUUID } = require('crypto');

const VALID_STATUSES = [
  'available',
  'in_use',
  'maintenance',
  'out_of_service',
];

// GET all bikes with optional filters
async function getAllBikes(filters = {}) {
  let query = 'SELECT * FROM bikes WHERE 1=1';
  const values = [];

  if (filters.status) {
    if (!VALID_STATUSES.includes(filters.status)) {
      const error = new Error('Invalid bike status');
      error.statusCode = 400;
      throw error;
    }

    values.push(filters.status);
    query += ` AND bike_status = $${values.length}`;
  }

  if (filters.dock_id) {
    values.push(filters.dock_id);
    query += ` AND dock_id = $${values.length}`;
  }

  query += ' ORDER BY bike_id';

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

// CREATE bike and save its QR code
async function createBike(data = {}) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const qrCode = `PEDALUP-BIKE-${randomUUID()}`;
    const qrImage = await QRCode.toDataURL(qrCode);

    const bikeResult = await client.query(
      `INSERT INTO bikes (dock_id, qr_code, bike_status)
       VALUES ($1, $2, 'available')
       RETURNING *`,
      [data.dock_id ?? null, qrCode]
    );

    await client.query(
      `INSERT INTO qr_codes (bike_id, qr_code)
       VALUES ($1, $2)`,
      [bikeResult.rows[0].bike_id, qrCode]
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

// UPDATE bike status
async function updateBikeStatus(bikeId, status) {
  if (!VALID_STATUSES.includes(status)) {
    const error = new Error('Invalid bike status');
    error.statusCode = 400;
    throw error;
  }

  const result = await pool.query(
    `UPDATE bikes
     SET bike_status = $1
     WHERE bike_id = $2
     RETURNING *`,
    [status, bikeId]
  );

  if (result.rows.length === 0) {
    const error = new Error('Bike not found');
    error.statusCode = 404;
    throw error;
  }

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
    `SELECT b.*
     FROM bikes b
     JOIN qr_codes q ON q.bike_id = b.bike_id
     WHERE q.qr_code = $1`,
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
  getAllBikes,
  getBikeById,
  createBike,
  updateBikeStatus,
  getBikeQRCode,
  getBikeByQRCode,
};
