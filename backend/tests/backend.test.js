const test = require('node:test');
const assert = require('node:assert');
const { scoreMatches } = require('../src/services/matchService');
const { deterministicKeywordSearch } = require('../src/services/aiFinderService');
const { validate } = require('../src/middleware/validate');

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
