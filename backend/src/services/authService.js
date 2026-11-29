const bcrypt = require('bcrypt');
const db = require('../config/db');

const register = async ({ full_name, email, password }) => {
  const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    const err = new Error('Email is already registered');
    err.status = 400;
    throw err;
  }

  const password_hash = await bcrypt.hash(password, 10);
  const [result] = await db.query(
    'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    [full_name, email, password_hash]
  );

  return {
    id: result.insertId,
    full_name,
    email,
    role: 'USER'
  };
};

const login = async ({ email, password }) => {
  const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  if (users.length === 0) {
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

  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role
  };
};

module.exports = {
  register,
  login
};
