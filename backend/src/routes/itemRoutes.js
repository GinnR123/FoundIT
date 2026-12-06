const express = require('express');
const router = express.Router();
const itemService = require('../services/itemService');
const { validate } = require('../middleware/validate');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const items = await itemService.getAllItems(req.user);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, validate(['type', 'title', 'description', 'category', 'location_name', 'contact_info']), async (req, res, next) => {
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

module.exports = router;
