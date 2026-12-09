const db = require('../config/db');

const getAllItems = async (user) => {
  const [rows] = await db.query('SELECT * FROM items ORDER BY created_at DESC');
  return rows.map(item => ({
    ...item,
    contact_info: (user && (Number(user.id) === Number(item.user_id) || user.role === 'ADMIN')) || item.contact_public === 1 || item.contact_public === true
      ? item.contact_info
      : null
  }));
};

const getItemById = async (id) => {
  const [rows] = await db.query('SELECT * FROM items WHERE id = ?', [id]);
  return rows[0] || null;
};

const createItem = async (data, userId) => {
  const {
    type,
    title,
    description,
    category,
    location_name,
    contact_info,
    contact_public = false,
    latitude = null,
    longitude = null,
    image_url = null,
    image_public_id = null,
    full_name = 'Community Member'
  } = data;

  const [result] = await db.query(
    `INSERT INTO items
     (user_id, full_name, contact_info, contact_public, type, title, description, category, location_name, latitude, longitude, image_url, image_public_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      full_name,
      contact_info,
      contact_public === true || contact_public === 1 ? 1 : 0,
      type,
      title,
      description,
      category,
      location_name,
      latitude !== undefined && latitude !== '' ? Number(latitude) : null,
      longitude !== undefined && longitude !== '' ? Number(longitude) : null,
      image_url,
      image_public_id
    ]
  );

  return getItemById(result.insertId);
};

const resolveItem = async (id, user) => {
  const item = await getItemById(id);
  if (!item) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }

  if (user.id !== item.user_id && user.role !== 'ADMIN') {
    const err = new Error('Forbidden');
    err.status = 403;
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
