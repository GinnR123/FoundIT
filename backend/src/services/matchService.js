const db = require('../config/db');

// Helper: Tokenize string into clean lowercase words
const tokenize = (text) => {
  if (!text) return new Set();
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2)
  );
};

// Helper: Jaccard similarity score (0 to 1)
const jaccardSimilarity = (setA, setB) => {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach(item => {
    if (setB.has(item)) intersection++;
  });
  const union = new Set([...setA, ...setB]).size;
  return intersection / union;
};

// Helper: Haversine distance in kilometers
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Pure calculation function for testing & core logic
const scoreMatches = (target, candidates, algo = 'v2') => {
  if (algo === 'v1') {
    // V1 Baseline: Exact category match
    return candidates
      .filter(c => c.category === target.category)
      .map(c => ({
        ...c,
        match_score: 1.0,
        match_reason: `Exact category match (${target.category})`,
        scoreBreakdown: { category: 1.0, keywords: 0, location: 0, dateProximity: 0 }
      }));
  }

  // V2 Improved: Multi-feature scoring (0 to 100 max)
  const targetTokens = tokenize(`${target.title} ${target.description}`);
  const targetDate = new Date(target.created_at).getTime();

  const scoredMatches = candidates.map(candidate => {
    let categoryScore = 0;
    let keywordScore = 0;
    let locationScore = 0;
    let dateScore = 0;

    // 1. Category match (30 pts max)
    if (candidate.category === target.category) {
      categoryScore = 30;
    }

    // 2. Keyword overlap (40 pts max)
    const candidateTokens = tokenize(`${candidate.title} ${candidate.description}`);
    const similarity = jaccardSimilarity(targetTokens, candidateTokens);
    keywordScore = Math.round(similarity * 40);

    // 3. Location similarity (20 pts max)
    if (target.location_name && candidate.location_name &&
        target.location_name.toLowerCase() === candidate.location_name.toLowerCase()) {
      locationScore = 20;
    } else {
      const dist = haversineDistance(target.latitude, target.longitude, candidate.latitude, candidate.longitude);
      if (dist !== null) {
        if (dist <= 1.0) locationScore = 20;
        else if (dist <= 5.0) locationScore = 10;
        else if (dist <= 10.0) locationScore = 5;
      } else if (target.location_name && candidate.location_name &&
                 (target.location_name.toLowerCase().includes(candidate.location_name.toLowerCase()) ||
                  candidate.location_name.toLowerCase().includes(target.location_name.toLowerCase()))) {
        locationScore = 10;
      }
    }

    // 4. Date proximity (10 pts max)
    const candidateDate = new Date(candidate.created_at).getTime();
    const diffDays = Math.abs(targetDate - candidateDate) / (1000 * 60 * 60 * 24);
    if (diffDays <= 1) dateScore = 10;
    else if (diffDays <= 3) dateScore = 7;
    else if (diffDays <= 7) dateScore = 5;
    else if (diffDays <= 14) dateScore = 2;

    const totalScore = categoryScore + keywordScore + locationScore + dateScore;

    // Build human-readable reason
    const reasons = [];
    if (categoryScore > 0) reasons.push(`Same category (${candidate.category})`);
    if (keywordScore > 0) reasons.push(`Keyword overlap (${keywordScore}/40)`);
    if (locationScore > 0) reasons.push(`Location proximity (${candidate.location_name})`);
    if (dateScore > 0) reasons.push(`Reported within ${Math.ceil(diffDays)} day(s)`);

    return {
      ...candidate,
      match_score: totalScore,
      match_reason: reasons.join(' · ') || 'Potential match',
      scoreBreakdown: {
        category: categoryScore,
        keywords: keywordScore,
        location: locationScore,
        dateProximity: dateScore
      }
    };
  });

  return scoredMatches
    .filter(m => m.match_score >= 15)
    .sort((a, b) => b.match_score - a.match_score);
};

const findMatches = async (itemId, algo = 'v2') => {
  const [targetRows] = await db.query('SELECT * FROM items WHERE id = ?', [itemId]);
  if (targetRows.length === 0) {
    const err = new Error('Item not found');
    err.status = 404;
    throw err;
  }
  const target = targetRows[0];
  const oppositeType = target.type === 'LOST' ? 'FOUND' : 'LOST';

  const [candidates] = await db.query(
    'SELECT * FROM items WHERE type = ? AND status = "OPEN" AND id != ?',
    [oppositeType, target.id]
  );

  return scoreMatches(target, candidates, algo);
};

module.exports = { findMatches, scoreMatches };
