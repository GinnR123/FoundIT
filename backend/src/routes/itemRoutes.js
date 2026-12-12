const express = require('express');
const router = express.Router();
const itemService = require('../services/itemService');
const { validate } = require('../middleware/validate');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

const { handleOptionalImageUpload } = require('../middleware/uploadMiddleware');
const cloudinaryService = require('../services/cloudinaryService');
const { scheduleWarehouseRefresh } = require('../services/warehouseRefreshService');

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
    scheduleWarehouseRefresh();
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/resolve', requireAuth, async (req, res, next) => {
  try {
    const updated = await itemService.resolveItem(req.params.id, req.user);
    res.json(updated);
    scheduleWarehouseRefresh();
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, handleOptionalImageUpload, validate(['title', 'description', 'category', 'location_name', 'area_type', 'contact_info']), async (req, res, next) => {
  let uploadedImage;
  let updateSucceeded = false;
  try {
    const existingItem = await itemService.getEditableItem(req.params.id, req.user);
    const data = req.body;
    if (req.file) {
      uploadedImage = await cloudinaryService.uploadImageBuffer(req.file.buffer);
      data.image_url = uploadedImage.image_url;
      data.image_public_id = uploadedImage.image_public_id;
    }
    if (data.remove_image === 'true') {
      data.image_url = null;
      data.image_public_id = null;
    }
    const updated = await itemService.updateItem(req.params.id, req.user, data, existingItem);
    updateSucceeded = true;
    if (data.image_url !== undefined && existingItem.image_public_id && existingItem.image_public_id !== data.image_public_id) {
      try {
        await cloudinaryService.deleteImage(existingItem.image_public_id);
      } catch (cleanupError) {
        console.error('Could not remove replaced report image:', cleanupError.message);
      }
    }
    res.json(updated);
    scheduleWarehouseRefresh();
  } catch (err) {
    if (uploadedImage && !updateSucceeded) {
      try {
        await cloudinaryService.deleteImage(uploadedImage.image_public_id);
      } catch (cleanupError) {
        console.error('Could not remove unlinked report image:', cleanupError.message);
      }
    }
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await itemService.deleteItem(req.params.id, req.user);
    res.status(204).end();
    scheduleWarehouseRefresh();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
