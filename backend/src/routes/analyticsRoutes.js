const express = require('express');
const router = express.Router();
const analyticsService = require('../services/analyticsService');

// GET /api/analytics/insights
router.get('/insights', async (req, res, next) => {
  try {
    const insights = await analyticsService.getInsights();
    res.json(insights);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
