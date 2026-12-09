const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const { handleImageUpload } = require('../middleware/uploadMiddleware');
const cloudinaryService = require('../services/cloudinaryService');

// POST /api/uploads/image
router.post('/image', requireAuth, handleImageUpload, async (req, res, next) => {
  try {
    const result = await cloudinaryService.uploadImageBuffer(req.file.buffer);
    res.status(201).json(result);
  } catch (err) {
    if (err.status === 503) {
      return res.status(503).json({ error: err.message });
    }
    next(err);
  }
});

module.exports = router;