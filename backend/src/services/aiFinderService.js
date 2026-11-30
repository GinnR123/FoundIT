const { GoogleGenAI, Type } = require('@google/genai');
const db = require('../config/db');

const GEMINI_MODELS = process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash']
  : ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 12000;

let defaultClient = null;
const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!defaultClient) {
    defaultClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return defaultClient;
};

const searchOpenItems = async (query = '', dateRange = {}, options = {}) => {
  // Query ONLY unclaimed items (status = 'OPEN')
  let sql = 'SELECT * FROM items WHERE status = "OPEN"';
  const params = [];

  const { startDate, endDate } = dateRange || {};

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

  // Empty query or empty dataset -> deterministic response immediately
  if (!query || !query.trim() || items.length === 0) {
    return deterministicKeywordSearch(items, query);
  }

  // Allow dependency injection of a mocked client in unit tests
  const aiClient = options.aiClient !== undefined ? options.aiClient : getGeminiClient();
  if (!aiClient) {
    return deterministicKeywordSearch(items, query);
  }

  try {
    return await geminiSemanticSearch(aiClient, items, query);
  } catch (err) {
    console.warn('[aiFinderService] Gemini search failed, falling back to keyword search:', err.message);
    return deterministicKeywordSearch(items, query);
  }
};

const callGeminiWithTimeout = async (aiClient, model, prompt) => {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`Gemini request timed out (${model})`)), GEMINI_TIMEOUT_MS);
    if (timeoutId.unref) timeoutId.unref();
  });

  try {
    return await Promise.race([
      aiClient.models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              item_ids: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
                description: 'Matching item IDs from the provided OPEN items list, ordered by relevance.'
              },
              summary: {
                type: Type.STRING,
                description: 'Brief, helpful summary of the search results.'
              }
            },
            required: ['item_ids', 'summary']
          }
        }
      }),
      timeoutPromise
    ]);
  } finally {
    clearTimeout(timeoutId);
  }
};

const geminiSemanticSearch = async (aiClient, items, query) => {
  const validIds = new Set(items.map(i => Number(i.id)));

  const candidateItems = items.map(item => ({
    id: item.id,
    type: item.type,
    title: item.title,
    description: item.description,
    category: item.category,
    location_name: item.location_name,
    created_at: item.created_at
  }));

  const prompt = [
    'You are the AI search assistant for FoundIt, a campus/community Lost & Found application.',
    'Analyze the user search query and select ONLY the matching items from the provided OPEN items list.',
    'Match based on semantic meaning, synonyms, item attributes, categories, locations, and likely typos.',
    'Rules:',
    '- Return ONLY item IDs that exist in the provided list. Never invent or guess IDs.',
    '- Order item_ids from most relevant to least relevant.',
    '- If no items reasonably match the query, return an empty array [] for item_ids.',
    '- Write a concise, helpful 1-2 sentence summary explaining the results.',
    '',
    `User Query: ${JSON.stringify(query.trim())}`,
    `OPEN Items: ${JSON.stringify(candidateItems)}`
  ].join('\n');

  let response = null;
  let lastError = null;

  for (const model of GEMINI_MODELS) {
    try {
      response = await callGeminiWithTimeout(aiClient, model, prompt);
      break;
    } catch (err) {
      lastError = err;
      console.warn(`[aiFinderService] Model ${model} failed (${err.message}), trying next fallback...`);
    }
  }

  if (!response) {
    throw lastError || new Error('All Gemini fallback models failed');
  }

  const rawText = typeof response?.text === 'function' ? response.text() : response?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini');
  }

  const parsed = JSON.parse(rawText);
  if (!parsed || !Array.isArray(parsed.item_ids) || typeof parsed.summary !== 'string') {
    throw new Error('Invalid JSON structure returned by Gemini');
  }

  // Strictly validate IDs against the OPEN database rows passed to this search
  const sanitizedIds = [];
  const seen = new Set();
  for (const rawId of parsed.item_ids) {
    const numId = Number(rawId);
    if (Number.isInteger(numId) && validIds.has(numId) && !seen.has(numId)) {
      seen.add(numId);
      sanitizedIds.push(numId);
    }
  }

  const summary = parsed.summary.trim() || (
    sanitizedIds.length > 0
      ? `Found ${sanitizedIds.length} open item(s) matching '${query}'.`
      : `No open items found matching '${query}'.`
  );

  return {
    item_ids: sanitizedIds,
    summary
  };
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