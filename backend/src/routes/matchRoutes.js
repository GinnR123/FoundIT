const express = require('express');
const router = express.Router({ mergeParams: true });
const matchService = require('../services/matchService');

// GET /api/items/:id/matches?algo=v2
router.get('/:id/matches', async (req, res, next) => {
  try {
    const algo = req.query.algo === 'v1' ? 'v1' : 'v2';
    const matches = await matchService.findMatches(req.params.id, algo);
    res.json(matches);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
