const express = require('express');
const router = express.Router();
const aiFinderService = require('../services/aiFinderService');

// POST /api/ai/search
router.post('/search', async (req, res, next) => {
  try {
    const { query, dateRange } = req.body;
    const result = await aiFinderService.searchOpenItems(query, dateRange);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
