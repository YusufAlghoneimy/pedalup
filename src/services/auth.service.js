const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const HttpError = require('../utils/httpError');

const SALT_ROUNDS = 10;
const EMAIL_RE = /^[^\s@]+@([a-z0-9-]+\.)*giu-uni\.de$/i; // GIU e-mails only (US-001)
const MAX_FAILED_ATTEMPTS = 5;   // riders only: lock after 5 wrong passwords...
const LOCK_MINUTES = 15;         // ...for 15 minutes

function signToken(id, role) {
  return jwt.sign({ sub: String(id), role }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

function newReferralCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 chars, fits VARCHAR(12)
}

// POST /api/auth/register: creates a RIDER (riders table).
// Admins are not created through the API; insert them in pgAdmin (see README).
async function register({ email, password } = {}) {
  if (!email || !password) throw new HttpError(400, 'email and password are required');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'A GIU e-mail (@giu-uni.de) is required');
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await pool.query(
    'SELECT 1 FROM riders WHERE lower(giu_email) = $1', [normalizedEmail]);
  if (existing.rowCount) throw new HttpError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // referral_code must be unique; retry in the (very unlikely) case of a clash.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO riders (giu_email, password_hash, referral_code)
         VALUES ($1, $2, $3)
         RETURNING rider_id, giu_email, email_verified, referral_code`,
        [normalizedEmail, passwordHash, newReferralCode()]
      );
      return { ...rows[0], role: 'rider' };
    } catch (err) {
      if (err.code === '23505' && err.constraint === 'uq_riders_referral_code') continue;
      if (err.code === '23505') throw new HttpError(409, 'Email already registered'); // race
      throw err;
    }
  }
  throw new HttpError(500, 'Could not generate a referral code');
}

// POST /api/auth/login: works for admins and riders with the same request.
// Checks the admins table first, then riders. Returns { token, user }.
async function login({ email, password } = {}) {
  if (!email || !password) throw new HttpError(400, 'email and password are required');
  const normalizedEmail = email.trim().toLowerCase();

  // ---- Admin? ----
  const adminRes = await pool.query(
    'SELECT admin_id, admin_email, password_hash FROM admins WHERE lower(admin_email) = $1',
    [normalizedEmail]);
  const admin = adminRes.rows[0];
  if (admin) {
    if (!(await bcrypt.compare(password, admin.password_hash))) {
      throw new HttpError(401, 'Invalid email or password');
    }
    return {
      token: signToken(admin.admin_id, 'admin'),
      user: { id: admin.admin_id, email: admin.admin_email, role: 'admin' },
    };
  }

  // ---- Rider? ----
  const riderRes = await pool.query(
    `SELECT rider_id, giu_email, password_hash, failed_login_attempts, locked_until
     FROM riders WHERE lower(giu_email) = $1`,
    [normalizedEmail]);
  const rider = riderRes.rows[0];
  // Same message for "no such email" and "wrong password" so attackers can't tell which.
  if (!rider) throw new HttpError(401, 'Invalid email or password');

  if (rider.locked_until && new Date(rider.locked_until) > new Date()) {
    throw new HttpError(403, `Account locked until ${new Date(rider.locked_until).toISOString()}`);
  }

  if (!(await bcrypt.compare(password, rider.password_hash))) {
    // Count the failure; on the 5th, lock the account and reset the counter.
    await pool.query(
      `UPDATE riders
       SET failed_login_attempts = CASE WHEN failed_login_attempts + 1 >= $2 THEN 0
                                        ELSE failed_login_attempts + 1 END,
           locked_until = CASE WHEN failed_login_attempts + 1 >= $2
                               THEN now() + make_interval(mins => $3) ELSE locked_until END
       WHERE rider_id = $1`,
      [rider.rider_id, MAX_FAILED_ATTEMPTS, LOCK_MINUTES]);
    throw new HttpError(401, 'Invalid email or password');
  }

  // Correct password: clear the counter and any old lock.
  await pool.query(
    'UPDATE riders SET failed_login_attempts = 0, locked_until = NULL WHERE rider_id = $1',
    [rider.rider_id]);

  return {
    token: signToken(rider.rider_id, 'rider'),
    user: { id: rider.rider_id, email: rider.giu_email, role: 'rider' },
  };
}

module.exports = { register, login };
