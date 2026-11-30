const test = require('node:test');
const assert = require('node:assert');
const { scoreMatches } = require('../src/services/matchService');
const { searchOpenItems, deterministicKeywordSearch } = require('../src/services/aiFinderService');
const { validate } = require('../src/middleware/validate');
const db = require('../src/config/db');

// 1. matchService tests (v1 vs v2 scoring & scoreBreakdown)
test('matchService v1: exact category match', () => {
  const target = { id: 1, type: 'LOST', category: 'Wallet / Bag', title: 'Wallet', description: 'Black', created_at: '2026-10-06 09:20:00' };
  const candidates = [
    { id: 2, type: 'FOUND', category: 'Wallet / Bag', title: 'Wallet found', description: 'Black leather', created_at: '2026-10-06 15:40:00' },
    { id: 3, type: 'FOUND', category: 'Keys', title: 'Keys found', description: 'Brass', created_at: '2026-10-06 15:40:00' }
  ];

  const results = scoreMatches(target, candidates, 'v1');
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].id, 2);
  assert.strictEqual(results[0].match_score, 1.0);
  assert.deepStrictEqual(results[0].scoreBreakdown, { category: 1.0, keywords: 0, location: 0, dateProximity: 0 });
});

test('matchService v2: multi-feature scoring and scoreBreakdown', () => {
  const target = {
    id: 1,
    type: 'LOST',
    category: 'Wallet / Bag',
    title: 'Black leather wallet',
    description: 'Bifold wallet with school ID',
    location_name: 'Main Library',
    latitude: 14.6507,
    longitude: 121.1029,
    created_at: '2026-10-06 09:20:00'
  };

  const candidates = [
    {
      id: 2,
      type: 'FOUND',
      category: 'Wallet / Bag',
      title: 'Black leather wallet',
      description: 'Found black leather wallet',
      location_name: 'Main Library',
      latitude: 14.6505,
      longitude: 121.1028,
      created_at: '2026-10-06 15:40:00'
    },
    {
      id: 3,
      type: 'FOUND',
      category: 'Gadget',
      title: 'Headphones',
      description: 'Wireless earbuds',
      location_name: 'Gym',
      latitude: 14.0,
      longitude: 121.0,
      created_at: '2026-11-01 09:20:00'
    }
  ];

  const results = scoreMatches(target, candidates, 'v2');
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].id, 2);
  assert.ok(results[0].match_score >= 15);
  assert.ok(results[0].scoreBreakdown.category > 0);
  assert.ok(results[0].scoreBreakdown.keywords > 0);
  assert.ok(results[0].scoreBreakdown.location > 0);
  assert.ok(results[0].scoreBreakdown.dateProximity > 0);
});

// 2. aiFinderService tests (deterministic offline keyword fallback)
test('aiFinderService offline deterministic keyword fallback', () => {
  const items = [
    { id: 1, title: 'Black leather wallet', description: 'Bifold', category: 'Wallet / Bag', location_name: 'Main Library' },
    { id: 2, title: 'Student ID card', description: 'Blue lanyard', category: 'ID / Document', location_name: 'Engineering' }
  ];

  const result = deterministicKeywordSearch(items, 'wallet');
  assert.ok(result);
  assert.deepStrictEqual(result.item_ids, [1]);
  assert.ok(result.summary.includes('1 open item(s)'));
});

// 3. validate middleware tests
test('validate middleware catches missing fields', () => {
  const middleware = validate(['title', 'category']);
  let status = 200;
  let jsonBody = null;

  const req = { body: { title: 'Test' } }; // missing category
  const res = {
    status(s) { status = s; return this; },
    json(b) { jsonBody = b; return this; }
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };

  middleware(req, res, next);

  assert.strictEqual(status, 400);
  assert.ok(jsonBody.error.includes('category'));
  assert.strictEqual(nextCalled, false);
});

test('validate middleware passes when all required fields present', () => {
  const middleware = validate(['title', 'category']);
  const req = { body: { title: 'Test', category: 'Gadget' } };
  const res = {
    status(s) { return this; },
    json(b) { return this; }
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };

  middleware(req, res, next);
  assert.strictEqual(nextCalled, true);
});

// 4. aiFinderService Gemini integration tests (mocked DB & mocked Gemini client)
test('aiFinderService Gemini: validates returned IDs against OPEN items and filters hallucinations', async (t) => {
  const sampleOpenItems = [
    { id: 10, type: 'FOUND', title: 'Silver hydroflask', description: 'Insulated water bottle', category: 'Bottle / Tumbler', location_name: 'Gym', created_at: '2026-10-08 10:00:00' },
    { id: 22, type: 'LOST', title: 'AirPods Pro case', description: 'White wireless earbuds', category: 'Gadget', location_name: 'Library', created_at: '2026-10-09 11:00:00' }
  ];

  let capturedSql = '';
  let capturedParams = [];
  t.mock.method(db, 'query', async (sql, params) => {
    capturedSql = sql;
    capturedParams = params;
    return [sampleOpenItems];
  });

  const mockAiClient = {
    models: {
      generateContent: async () => ({
        text: JSON.stringify({
          item_ids: [22, 999, 10, 22, -5],
          summary: 'Found your wireless earphones and a water bottle.'
        })
      })
    }
  };

  const result = await searchOpenItems(
    'lost my wireless earphones',
    { startDate: '2026-10-01', endDate: '2026-10-15' },
    { aiClient: mockAiClient }
  );

  assert.ok(capturedSql.includes('status = "OPEN"'));
  assert.deepStrictEqual(capturedParams, ['2026-10-01', '2026-10-15 23:59:59']);
  assert.deepStrictEqual(result, {
    item_ids: [22, 10],
    summary: 'Found your wireless earphones and a water bottle.'
  });
});

test('aiFinderService Gemini: falls back to deterministic keyword search when API key is missing', async (t) => {
  const sampleOpenItems = [
    { id: 1, title: 'Black leather wallet', description: 'Bifold', category: 'Wallet / Bag', location_name: 'Main Library' },
    { id: 2, title: 'Brass house keys', description: 'Keychain', category: 'Keys', location_name: 'Cafeteria' }
  ];

  t.mock.method(db, 'query', async () => [sampleOpenItems]);

  const originalKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const result = await searchOpenItems('wallet');
    assert.deepStrictEqual(result.item_ids, [1]);
    assert.ok(result.summary.includes('1 open item(s)'));
  } finally {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    }
  }
});

test('aiFinderService Gemini: falls back when Gemini throws rate-limit or network error', async (t) => {
  const sampleOpenItems = [
    { id: 5, title: 'Blue umbrella', description: 'Foldable umbrella', category: 'Accessory', location_name: 'Gate 2' }
  ];

  t.mock.method(db, 'query', async () => [sampleOpenItems]);

  const failingAiClient = {
    models: {
      generateContent: async () => {
        throw new Error('429 RESOURCE_EXHAUSTED: Rate limit exceeded');
      }
    }
  };

  const result = await searchOpenItems('umbrella', {}, { aiClient: failingAiClient });
  assert.deepStrictEqual(result.item_ids, [5]);
  assert.ok(result.summary.includes("matching 'umbrella'"));
});

test('aiFinderService Gemini: falls back when Gemini returns invalid JSON', async (t) => {
  const sampleOpenItems = [
    { id: 7, title: 'Casio scientific calculator', description: 'Grey calculator', category: 'Electronics', location_name: 'Room 302' }
  ];

  t.mock.method(db, 'query', async () => [sampleOpenItems]);

  const malformedAiClient = {
    models: {
      generateContent: async () => ({
        text: 'Sorry, I cannot process that request right now.'
      })
    }
  };

  const result = await searchOpenItems('calculator', {}, { aiClient: malformedAiClient });
  assert.deepStrictEqual(result.item_ids, [7]);
  assert.ok(result.summary.includes("matching 'calculator'"));
});