const express = require('express');
const router = express.Router();
const aiFinderService = require('../services/aiFinderService');
const aiVisionService = require('../services/aiVisionService');
const { requireAuth } = require('../middleware/authMiddleware');
const { handleImageUpload } = require('../middleware/uploadMiddleware');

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

// POST /api/ai/scan-image
router.post('/scan-image', requireAuth, handleImageUpload, async (req, res, next) => {
  try {
    const result = await aiVisionService.scanImageForSensitiveData(
      req.file.buffer,
      req.file.mimetype
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;