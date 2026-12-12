const express = require('express');
const router = express.Router();
const itemService = require('../services/itemService');
const { validate } = require('../middleware/validate');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

const { handleImageUpload } = require('../middleware/uploadMiddleware');
const cloudinaryService = require('../services/cloudinaryService');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const items = await itemService.getAllItems(req.user);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, validate(['type', 'title', 'description', 'category', 'location_name', 'area_type', 'contact_info']), async (req, res, next) => {
  try {
    const newItem = await itemService.createItem(req.body, req.user.id);
    res.status(201).json(newItem);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/resolve', requireAuth, async (req, res, next) => {
  try {
    const updated = await itemService.resolveItem(req.params.id, req.user);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, handleImageUpload, async (req, res, next) => {
  try {
    const data = req.body;
    if (req.file) {
      const result = await cloudinaryService.uploadImageBuffer(req.file.buffer);
      data.image_url = result.image_url;
      data.image_public_id = result.image_public_id;
    }
    if (data.remove_image === 'true') {
      data.image_url = null;
      data.image_public_id = null;
    }
    const updated = await itemService.updateItem(req.params.id, req.user, data);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await itemService.deleteItem(req.params.id, req.user);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
