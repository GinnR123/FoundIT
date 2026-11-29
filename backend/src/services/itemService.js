const db = require('../config/db');

const getAllItems = async () => {
  const [rows] = await db.query('SELECT * FROM items ORDER BY created_at DESC');
  return rows;
};

const getItemById = async (id) => {
  const [rows] = await db.query('SELECT * FROM items WHERE id = ?', [id]);
  return rows[0] || null;
};

const createItem = async (data) => {
  const {
    type,
    title,
    description,
    category,
    location_name,
    contact_info,
    latitude = null,
    longitude = null,
    user_id = null,
    full_name = 'Community Member'
  } = data;

  const [result] = await db.query(
    `INSERT INTO items
     (user_id, full_name, contact_info, type, title, description, category, location_name, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user_id || null,
      full_name || 'Community Member',
      contact_info,
      type,
      title,
      description,
      category,
      location_name,
      latitude !== undefined && latitude !== '' ? Number(latitude) : null,
      longitude !== undefined && longitude !== '' ? Number(longitude) : null
    ]
  );

  return getItemById(result.insertId);
};

const resolveItem = async (id) => {
  const item = await getItemById(id);
  if (!item) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }

  await db.query('UPDATE items SET status = ? WHERE id = ?', ['RESOLVED', id]);
  return getItemById(id);
};

module.exports = {
  getAllItems,
  getItemById,
  createItem,
  resolveItem
};
