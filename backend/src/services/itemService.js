const db = require('../config/db');

const getAllItems = async (user) => {
  const [rows] = await db.query('SELECT * FROM items WHERE deleted_at IS NULL ORDER BY created_at DESC');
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
    area_type,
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
     (user_id, full_name, contact_info, contact_public, type, title, description, category, location_name, area_type, latitude, longitude, image_url, image_public_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      area_type,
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

  await db.query('UPDATE items SET status = ? WHERE id = ? AND deleted_at IS NULL', ['RESOLVED', id]);
  return getItemById(id);
};

const getEditableItem = async (id, user) => {
  const item = await getItemById(id);
  if (!item || item.deleted_at) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }
  if (Number(user.id) !== Number(item.user_id) && user.role !== 'ADMIN') {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  return item;
};

const updateItem = async (id, user, data, existingItem) => {
  const item = existingItem || await getEditableItem(id, user);
  if (!item || item.deleted_at) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }
  if (Number(user.id) !== Number(item.user_id) && user.role !== 'ADMIN') {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }

  const requiredTextFields = ['title', 'description', 'category', 'location_name', 'area_type', 'contact_info'];
  if (!data || requiredTextFields.some((field) => typeof data[field] !== 'string' || !data[field].trim())) {
    const err = new Error('Required report fields must be non-empty strings.');
    err.status = 400;
    throw err;
  }

  const contactPublic = data.contact_public === true || data.contact_public === 1 || data.contact_public === '1' || data.contact_public === 'true';

  const updates = [
    data.title.trim(), data.description.trim(), data.category, data.location_name.trim(), data.area_type,
    data.contact_info.trim(), contactPublic ? 1 : 0,
    data.latitude == null || data.latitude === '' ? null : Number(data.latitude),
    data.longitude == null || data.longitude === '' ? null : Number(data.longitude)
  ];
  let query = 'UPDATE items SET title = ?, description = ?, category = ?, location_name = ?, area_type = ?, contact_info = ?, contact_public = ?, latitude = ?, longitude = ?';

  if (data.image_url !== undefined) {
    query += ', image_url = ?, image_public_id = ?';
    updates.push(data.image_url, data.image_public_id || null);
  }

  query += ' WHERE id = ?';
  updates.push(id);

  await db.query(query, updates);
  return getItemById(id);
};

const deleteItem = async (id, user) => {
  const item = await getItemById(id);
  if (!item || item.deleted_at) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }
  if (Number(user.id) !== Number(item.user_id) && user.role !== 'ADMIN') {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }
  await db.query('UPDATE items SET deleted_at = NOW() WHERE id = ?', [id]);
};

module.exports = {
  getAllItems,
  getItemById,
  getEditableItem,
  createItem,
  resolveItem,
  updateItem,
  deleteItem
};
