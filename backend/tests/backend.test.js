const test = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const { scoreMatches } = require('../src/services/matchService');
const { searchOpenItems, deterministicKeywordSearch } = require('../src/services/aiFinderService');
const { validate } = require('../src/middleware/validate');
const { requireAuth, optionalAuth } = require('../src/middleware/authMiddleware');
const itemService = require('../src/services/itemService');
const db = require('../src/config/db');

// Setup environment for tests
process.env.JWT_SECRET = 'test-secret';
process.env.GOOGLE_CLIENT_ID = 'test-client-id';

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
    description: 'Bifold wallet with membership card',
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
    { id: 2, title: 'Photo ID card', description: 'Blue lanyard', category: 'ID / Document', location_name: 'Community Center' }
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
// 5. JWT & Auth Middleware tests
test('requireAuth: returns 401 if no token', async () => {
  const req = { headers: {} };
  let status = 0;
  const res = { status: (s) => { status = s; return { json: () => {} }; } };
  await requireAuth(req, res, () => {});
  assert.strictEqual(status, 401);
});

test('requireAuth: sets req.user if token valid', async () => {
  const user = { id: 1, email: 'test@example.com' };
  const token = jwt.sign(user, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  let nextCalled = false;
  await requireAuth(req, {}, () => { nextCalled = true; });
  assert.ok(nextCalled);
  assert.strictEqual(req.user.id, 1);
});

test('optionalAuth: sets req.user to null if no token', async () => {
  const req = { headers: {} };
  await optionalAuth(req, {}, () => {});
  assert.strictEqual(req.user, null);
});

// 6. Privacy: contact_info stripping
test('itemService.getAllItems: strips contact_info for unauthenticated', async (t) => {
  const mockItems = [{ id: 1, user_id: 2, contact_info: 'secret' }];
  t.mock.method(db, 'query', async () => [mockItems]);
  
  const results = await itemService.getAllItems(null);
  assert.strictEqual(results[0].contact_info, null);
});

test('itemService.getAllItems: reveals contact_info only for public reports or authorized users', async (t) => {
  const mockItems = [
    { id: 1, user_id: 2, contact_info: 'private', contact_public: 0 },
    { id: 2, user_id: 3, contact_info: 'public', contact_public: 1 }
  ];
  t.mock.method(db, 'query', async () => [mockItems]);

  const results = await itemService.getAllItems(null);
  assert.strictEqual(results[0].contact_info, null);
  assert.strictEqual(results[1].contact_info, 'public');
});

test('itemService.getAllItems: keeps contact_info for owner or admin', async (t) => {
  const mockItems = [{ id: 1, user_id: 2, contact_info: 'secret' }];
  t.mock.method(db, 'query', async () => [mockItems]);
  
  const ownerResults = await itemService.getAllItems({ id: 2, role: 'USER' });
  assert.strictEqual(ownerResults[0].contact_info, 'secret');

  const adminResults = await itemService.getAllItems({ id: 99, role: 'ADMIN' });
  assert.strictEqual(adminResults[0].contact_info, 'secret');
});

// 7. Permissions: Resolve checks
test('itemService.resolveItem: throws 403 if not owner or admin', async (t) => {
  const mockItem = { id: 1, user_id: 2 };
  t.mock.method(db, 'query', async (sql) => {
    if (sql.includes('SELECT * FROM items')) return [[mockItem]];
    return [[]];
  });
  
  await assert.rejects(
    itemService.resolveItem(1, { id: 3, role: 'USER' }),
    (err) => {
      assert.strictEqual(err.status, 403);
      return true;
    }
  );
});

// 8. Validation: type and numeric bounds
test('validate middleware: checks type, lat/lng bounds', () => {
  const middleware = validate(['type']);
  let result;
  const res = { status: (s) => ({ json: (j) => { result = { s, j }; } }) };
  
  // Invalid type
  middleware({ body: { type: 'INVALID' } }, res, () => {});
  assert.strictEqual(result.s, 400);
  assert.ok(result.j.error.toLowerCase().includes('type'));

  // Invalid lat
  middleware({ body: { type: 'LOST', latitude: 100 } }, res, () => {});
  assert.strictEqual(result.s, 400);
  assert.ok(result.j.error.toLowerCase().includes('latitude'));
});

// 9. Feature 4: image fields support
test('itemService.createItem: supports image_url and image_public_id', async (t) => {
  let capturedParams = [];
  t.mock.method(db, 'query', async (sql, params) => {
    if (sql.includes('INSERT INTO items')) {
      capturedParams = params;
      return [{ insertId: 100 }];
    }
    return [[{ id: 100 }]];
  });

  await itemService.createItem({
    type: 'LOST', title: 'T', description: 'D', category: 'C', location_name: 'L', contact_info: 'CI',
    image_url: 'http://img.com', image_public_id: 'p123'
  }, 1);

  assert.ok(capturedParams.includes('http://img.com'));
  assert.ok(capturedParams.includes('p123'));
});
