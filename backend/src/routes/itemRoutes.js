const express = require('express');
const router = express.Router();
const itemService = require('../services/itemService');
const { validate } = require('../middleware/validate');

router.get('/', async (req, res, next) => {
  try {
    const items = await itemService.getAllItems();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(['type', 'title', 'description', 'category', 'location_name', 'contact_info']), async (req, res, next) => {
  try {
    const newItem = await itemService.createItem(req.body);
    res.status(201).json(newItem);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/resolve', async (req, res, next) => {
  try {
    const updated = await itemService.resolveItem(req.params.id);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
