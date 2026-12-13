require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const db = require('../src/config/db');
const { searchOpenItems, deterministicKeywordSearch } = require('../src/services/aiFinderService');

// 18 benchmark queries mapped to exact OPEN item IDs in backend/sql/seed.sql (IDs 9..32)
// Note: IDs 1..8 are RESOLVED and must NOT be returned by either method.
const BENCHMARK_QUERIES = [
  // 1. Exact Wording Matches (4 queries)
  { id: 'Q01', category: 'Exact Wording', query: 'Blue water bottle', expected_ids: [30, 31] },
  { id: 'Q02', category: 'Exact Wording', query: 'Green backpack', expected_ids: [15, 16] },
  { id: 'Q03', category: 'Exact Wording', query: 'Spiral-bound reference manual', expected_ids: [21, 22] },
  { id: 'Q04', category: 'Exact Wording', query: 'USB flash drive 32GB', expected_ids: [29] },

  // 2. Synonyms & Paraphrases (5 queries)
  { id: 'Q05', category: 'Synonyms / Paraphrase', query: 'wireless earphones', expected_ids: [9, 10] },
  { id: 'Q06', category: 'Synonyms / Paraphrase', query: 'eyeglasses spectacles', expected_ids: [27, 28] },
  { id: 'Q07', category: 'Synonyms / Paraphrase', query: 'silver jewelry pendant', expected_ids: [23, 24] },
  { id: 'Q08', category: 'Synonyms / Paraphrase', query: 'thumb drive memory stick', expected_ids: [29] },
  { id: 'Q09', category: 'Synonyms / Paraphrase', query: 'ginger kitten near apartments', expected_ids: [17, 18] },

  // 3. Vague / Natural-Language Descriptions (4 queries)
  { id: 'Q10', category: 'Vague Description', query: 'something to drink left in the cafeteria', expected_ids: [30, 31] },
  { id: 'Q11', category: 'Vague Description', query: 'lost my coat with a cellphone in the pocket', expected_ids: [13, 14] },
  { id: 'Q12', category: 'Vague Description', query: 'keys with a small red light attached', expected_ids: [11, 12] },
  { id: 'Q13', category: 'Vague Description', query: 'tan billfold with bus pass', expected_ids: [32] },

  // 4. Spelling Mistakes / Typos (3 queries)
  { id: 'Q14', category: 'Typos / Misspellings', query: 'prescripton glases', expected_ids: [27, 28] },
  { id: 'Q15', category: 'Typos / Misspellings', query: 'bycicle lock keyz', expected_ids: [25, 26] },
  { id: 'Q16', category: 'Typos / Misspellings', query: 'wter botle', expected_ids: [30, 31] },

  // 5. No-Match / Resolved-Only Queries (2 queries — expected: [])
  // Q17 tests a non-existent item; Q18 tests a RESOLVED item (IDs 7 & 8) which must stay excluded
  { id: 'Q17', category: 'No Match / Guardrail', query: 'Nintendo Switch OLED console', expected_ids: [] },
  { id: 'Q18', category: 'No Match / Guardrail', query: 'yellow umbrella wooden handle', expected_ids: [] }
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const evaluateResult = (expectedIds, returnedIds) => {
  const expected = new Set(expectedIds);
  const returned = new Set(returnedIds);

  let truePositives = 0;
  let falsePositives = 0;

  for (const id of returned) {
    if (expected.has(id)) truePositives++;
    else falsePositives++;
  }

  let precision = 0;
  let recall = 0;

  if (expected.size === 0 && returned.size === 0) {
    precision = 1;
    recall = 1;
  } else {
    precision = returned.size > 0 ? truePositives / returned.size : 0;
    recall = expected.size > 0 ? truePositives / expected.size : 0;
  }

  const f1 = (precision + recall) > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    truePositives,
    falsePositives,
    precision,
    recall,
    f1
  };
};

const runEvaluation = async () => {
  if (!process.env.GEMINI_API_KEY) {
    console.error('ERROR: GEMINI_API_KEY is missing in backend/.env');
    process.exit(1);
  }

  const [openItems] = await db.query('SELECT * FROM items WHERE status = "OPEN" ORDER BY created_at DESC');
  console.log(`Loaded ${openItems.length} OPEN items from database.\n`);

  const rows = [];

  for (let i = 0; i < BENCHMARK_QUERIES.length; i++) {
    const tc = BENCHMARK_QUERIES[i];
    process.stdout.write(`[${i + 1}/${BENCHMARK_QUERIES.length}] Running ${tc.id} (${tc.category}): "${tc.query}" ... `);

    // 1. Baseline: Deterministic Keyword Search
    const kwStart = performance.now();
    const kwResult = deterministicKeywordSearch(openItems, tc.query);
    const kwLatencyMs = performance.now() - kwStart;
    const kwMetrics = evaluateResult(tc.expected_ids, kwResult.item_ids);

    // 2. Live Gemini Semantic Search
    const aiStart = performance.now();
    const aiResult = await searchOpenItems(tc.query);
    const aiLatencyMs = performance.now() - aiStart;
    const aiMetrics = evaluateResult(tc.expected_ids, aiResult.item_ids);

    console.log(`Done (KW F1=${(kwMetrics.f1 * 100).toFixed(0)}%, AI F1=${(aiMetrics.f1 * 100).toFixed(0)}%, AI ${aiLatencyMs.toFixed(0)}ms)`);

    rows.push({
      ...tc,
      kwIds: kwResult.item_ids,
      kwLatencyMs,
      kwMetrics,
      aiIds: aiResult.item_ids,
      aiSummary: aiResult.summary,
      aiLatencyMs,
      aiMetrics
    });

    // Small pause between requests to respect Free Tier RPM limits
    if (i < BENCHMARK_QUERIES.length - 1) {
      await sleep(1500);
    }
  }

  const avg = (arr, fn) => arr.reduce((sum, x) => sum + fn(x), 0) / arr.length;
  const totalFp = (arr, fn) => arr.reduce((sum, x) => sum + fn(x), 0);

  const summaryStats = {
    kwPrecision: avg(rows, r => r.kwMetrics.precision) * 100,
    kwRecall: avg(rows, r => r.kwMetrics.recall) * 100,
    kwF1: avg(rows, r => r.kwMetrics.f1) * 100,
    kwFP: totalFp(rows, r => r.kwMetrics.falsePositives),
    kwLatency: avg(rows, r => r.kwLatencyMs),

    aiPrecision: avg(rows, r => r.aiMetrics.precision) * 100,
    aiRecall: avg(rows, r => r.aiMetrics.recall) * 100,
    aiF1: avg(rows, r => r.aiMetrics.f1) * 100,
    aiFP: totalFp(rows, r => r.aiMetrics.falsePositives),
    aiLatency: avg(rows, r => r.aiLatencyMs)
  };

  // Generate Markdown Report
  const mdLines = [
    '# FoundIt — Search Quality Evaluation Report',
    '',
    `- **Dataset:** ${openItems.length} OPEN items (out of 32 seeded items; 8 RESOLVED items excluded)`,
    `- **Queries Evaluated:** ${rows.length} queries across 5 categories`,
    `- **Generated:** ${new Date().toISOString()}`,
    '',
    '## Overall Comparison Summary',
    '',
    '| Metric | Deterministic Keyword Search | Gemini Semantic Search |',
    '| :--- | :---: | :---: |',
    `| **Mean Precision** | ${summaryStats.kwPrecision.toFixed(1)}% | **${summaryStats.aiPrecision.toFixed(1)}%** |`,
    `| **Mean Recall** | ${summaryStats.kwRecall.toFixed(1)}% | **${summaryStats.aiRecall.toFixed(1)}%** |`,
    `| **Mean F1 Score** | ${summaryStats.kwF1.toFixed(1)}% | **${summaryStats.aiF1.toFixed(1)}%** |`,
    `| **Total False Positives** | ${summaryStats.kwFP} | **${summaryStats.aiFP}** |`,
    `| **Mean Latency (ms)** | ${summaryStats.kwLatency.toFixed(2)} ms | ${summaryStats.aiLatency.toFixed(0)} ms |`,
    '',
    '## Query-by-Query Results',
    '',
    '| ID | Category | Query | Expected IDs | Keyword IDs (P / R) | Gemini IDs (P / R) | Gemini Latency |',
    '| :--- | :--- | :--- | :---: | :---: | :---: | :---: |'
  ];

  for (const r of rows) {
    const expStr = `[${r.expected_ids.join(', ')}]`;
    const kwStr = `[${r.kwIds.join(', ')}] (${(r.kwMetrics.precision * 100).toFixed(0)}% / ${(r.kwMetrics.recall * 100).toFixed(0)}%)`;
    const aiStr = `[${r.aiIds.join(', ')}] (${(r.aiMetrics.precision * 100).toFixed(0)}% / ${(r.aiMetrics.recall * 100).toFixed(0)}%)`;
    mdLines.push(`| ${r.id} | ${r.category} | ${r.query} | ${expStr} | ${kwStr} | ${aiStr} | ${r.aiLatencyMs.toFixed(0)} ms |`);
  }

  const reportPath = path.join(__dirname, 'search_evaluation_report.md');
  fs.writeFileSync(reportPath, mdLines.join('\n'), 'utf8');

  console.log('\n=== SUMMARY ===');
  console.log(`Keyword Search -> Precision: ${summaryStats.kwPrecision.toFixed(1)}%, Recall: ${summaryStats.kwRecall.toFixed(1)}%, F1: ${summaryStats.kwF1.toFixed(1)}%, False Positives: ${summaryStats.kwFP}, Avg Latency: ${summaryStats.kwLatency.toFixed(2)} ms`);
  console.log(`Gemini Search  -> Precision: ${summaryStats.aiPrecision.toFixed(1)}%, Recall: ${summaryStats.aiRecall.toFixed(1)}%, F1: ${summaryStats.aiF1.toFixed(1)}%, False Positives: ${summaryStats.aiFP}, Avg Latency: ${summaryStats.aiLatency.toFixed(0)} ms`);
  console.log(`\nFull report saved to: ${reportPath}`);

  process.exit(0);
};

runEvaluation().catch((err) => {
  console.error('Evaluation failed:', err);
  process.exit(1);
});
