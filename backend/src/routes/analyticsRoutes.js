const express = require('express');
const router = express.Router();
const analyticsService = require('../services/analyticsService');
const { requireAuth } = require('../middleware/authMiddleware');

const { runEtl } = require('../services/etlService');

let isEtlRunning = false;

// POST /api/analytics/refresh
router.post('/refresh', requireAuth, async (req, res, next) => {
  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  if (isEtlRunning) {
    return res.status(429).json({ error: 'ETL process is already running.' });
  }
  isEtlRunning = true;
  try {
    const summary = await runEtl();
    res.json({ message: 'ETL process completed successfully.', summary, timestamp: new Date().toISOString() });
  } catch (err) {
    next(err);
  } finally {
    isEtlRunning = false;
  }
});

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
