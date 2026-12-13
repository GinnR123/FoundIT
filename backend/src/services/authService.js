const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const db = require('../config/db');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

const register = async ({ full_name, email, password, policyVersion }) => {
  if (typeof password !== 'string' || password.length < 8) {
    const err = new Error('Password must be at least 8 characters');
    err.status = 400;
    throw err;
  }

  if (!policyVersion) {
    const err = new Error('Policy version acceptance is required');
    err.status = 400;
    throw err;
  }

  const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    const err = new Error('Email is already registered');
    err.status = 400;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    'INSERT INTO users (full_name, email, password_hash, policy_version, policy_accepted_at) VALUES (?, ?, ?, ?, NOW())',
    [full_name, email, password_hash, policyVersion]
  );

  const user = { id: result.insertId, full_name, email, role: 'USER' };
  return { token: generateToken(user), user };
};

const login = async ({ email, password }) => {
  const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  if (users.length === 0 || !users[0].password_hash) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const user = users[0];
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const userData = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
  return { token: generateToken(userData), user: userData };
};

const googleLogin = async ({ idToken, policyVersion }) => {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID
  });
  const payload = ticket.getPayload();
  const { sub: google_id, email, name: full_name } = payload;

  const [users] = await db.query('SELECT * FROM users WHERE google_id = ? OR email = ?', [google_id, email]);

  if (users.length > 0) {
    let user = users[0];
    if (!user.google_id) {
      await db.query('UPDATE users SET google_id = ? WHERE id = ?', [google_id, user.id]);
      user.google_id = google_id;
    }
    const userData = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };
    return { token: generateToken(userData), user: userData };
  }

  if (!policyVersion) {
    return { error: 'Policy version acceptance is required', requiresPolicyAcceptance: true };
  }

  const [result] = await db.query(
    'INSERT INTO users (full_name, email, google_id, policy_version, policy_accepted_at) VALUES (?, ?, ?, ?, NOW())',
    [full_name, email, google_id, policyVersion]
  );

  const newUser = { id: result.insertId, full_name, email, role: 'USER' };
  return { token: generateToken(newUser), user: newUser };
};

module.exports = {
  register,
  login,
  googleLogin
};
