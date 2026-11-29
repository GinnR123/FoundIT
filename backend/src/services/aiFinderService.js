const db = require('../config/db');

const searchOpenItems = async (query = '', dateRange = {}) => {
  // Query ONLY unclaimed items (status = 'OPEN')
  let sql = 'SELECT * FROM items WHERE status = "OPEN"';
  const params = [];

  const { startDate, endDate } = dateRange;

  if (startDate) {
    sql += ' AND created_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND created_at <= ?';
    params.push(endDate + ' 23:59:59');
  }

  sql += ' ORDER BY created_at DESC';

  const [items] = await db.query(sql, params);

  // If GEMINI_API_KEY is available in process.env, Member 3 can hook Gemini here.
  // Otherwise, run the offline deterministic keyword + date fallback:
  if (!process.env.GEMINI_API_KEY) {
    return deterministicKeywordSearch(items, query);
  }

  // Placeholder for Gemini integration (Member 3 will add Gemini API call here)
  return deterministicKeywordSearch(items, query);
};

// Deterministic offline keyword search fallback
const deterministicKeywordSearch = (items, query) => {
  if (!query || !query.trim()) {
    const item_ids = items.map(i => i.id);
    return {
      item_ids,
      summary: `Found ${item_ids.length} open item(s).`
    };
  }

  const tokens = query
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(t => t.length > 1);

  if (tokens.length === 0) {
    const item_ids = items.map(i => i.id);
    return {
      item_ids,
      summary: `Found ${item_ids.length} open item(s).`
    };
  }

  const scored = items.map(item => {
    const text = `${item.title} ${item.description} ${item.category} ${item.location_name}`.toLowerCase();
    let score = 0;
    tokens.forEach(token => {
      if (text.includes(token)) score++;
    });
    return { id: item.id, score };
  });

  const matching = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score);
  const item_ids = matching.map(m => m.id);

  const summary = item_ids.length > 0
    ? `Found ${item_ids.length} open item(s) matching '${query}'.`
    : `No open items found matching '${query}'.`;

  return { item_ids, summary };
};

module.exports = { searchOpenItems, deterministicKeywordSearch };
