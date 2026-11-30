require('dotenv').config();
// Disable external Gemini network calls so load metrics reflect Express + MySQL capacity
delete process.env.GEMINI_API_KEY;

const fs = require('fs');
const path = require('path');
const http = require('http');
const { performance } = require('perf_hooks');
const app = require('../src/server');

const LOAD_TIERS = [
  { name: 'Light', concurrency: 5, durationMs: 5000 },
  { name: 'Moderate', concurrency: 20, durationMs: 8000 },
  { name: 'Stress', concurrency: 50, durationMs: 10000 }
];

const WORKLOAD_ENDPOINTS = [
  {
    name: 'GET /api/items',
    method: 'GET',
    path: '/api/items'
  },
  {
    name: 'GET /api/items/9/matches?algo=v2',
    method: 'GET',
    path: '/api/items/9/matches?algo=v2'
  },
  {
    name: 'POST /api/ai/search',
    method: 'POST',
    path: '/api/ai/search',
    body: JSON.stringify({ query: 'blue water bottle' })
  },
  {
    name: 'GET /api/analytics/insights',
    method: 'GET',
    path: '/api/analytics/insights'
  }
];

const percentile = (sortedArr, p) => {
  if (sortedArr.length === 0) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.ceil((p / 100) * sortedArr.length) - 1);
  return sortedArr[idx];
};

const sendRequest = (port, endpoint) => {
  return new Promise((resolve) => {
    const start = performance.now();
    const headers = endpoint.body
      ? {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(endpoint.body)
        }
      : {};

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: endpoint.path,
        method: endpoint.method,
        headers
      },
      (res) => {
        res.resume(); // Drain response body cleanly
        res.on('end', () => {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            latencyMs: performance.now() - start
          });
        });
      }
    );

    req.on('error', () => {
      resolve({
        ok: false,
        status: 0,
        latencyMs: performance.now() - start
      });
    });

    if (endpoint.body) {
      req.write(endpoint.body);
    }
    req.end();
  });
};

const runTier = async (port, tier) => {
  const endTime = performance.now() + tier.durationMs;
  const endpointStats = {};
  for (const ep of WORKLOAD_ENDPOINTS) {
    endpointStats[ep.name] = { total: 0, errors: 0, latencies: [] };
  }

  let rrIndex = 0;

  const worker = async () => {
    while (performance.now() < endTime) {
      const ep = WORKLOAD_ENDPOINTS[rrIndex % WORKLOAD_ENDPOINTS.length];
      rrIndex++;
      const res = await sendRequest(port, ep);
      const bucket = endpointStats[ep.name];
      bucket.total++;
      if (!res.ok) bucket.errors++;
      bucket.latencies.push(res.latencyMs);
    }
  };

  const t0 = performance.now();
  await Promise.all(Array.from({ length: tier.concurrency }, () => worker()));
  const elapsedSec = (performance.now() - t0) / 1000;

  const allLatencies = [];
  let totalRequests = 0;
  let totalErrors = 0;

  const perEndpoint = WORKLOAD_ENDPOINTS.map((ep) => {
    const b = endpointStats[ep.name];
    b.latencies.sort((a, z) => a - z);
    totalRequests += b.total;
    totalErrors += b.errors;
    allLatencies.push(...b.latencies);

    const mean = b.latencies.length
      ? b.latencies.reduce((s, v) => s + v, 0) / b.latencies.length
      : 0;

    return {
      name: ep.name,
      requests: b.total,
      rps: b.total / elapsedSec,
      errorRate: b.total ? (b.errors / b.total) * 100 : 0,
      meanMs: mean,
      p50Ms: percentile(b.latencies, 50),
      p95Ms: percentile(b.latencies, 95),
      p99Ms: percentile(b.latencies, 99)
    };
  });

  allLatencies.sort((a, z) => a - z);
  const overallMean = allLatencies.length
    ? allLatencies.reduce((s, v) => s + v, 0) / allLatencies.length
    : 0;

  return {
    tier: tier.name,
    concurrency: tier.concurrency,
    elapsedSec,
    totalRequests,
    rps: totalRequests / elapsedSec,
    errorRate: totalRequests ? (totalErrors / totalRequests) * 100 : 0,
    meanMs: overallMean,
    p50Ms: percentile(allLatencies, 50),
    p95Ms: percentile(allLatencies, 95),
    p99Ms: percentile(allLatencies, 99),
    perEndpoint
  };
};

const main = async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  // Warmup pass so MySQL connection pool initializes before timing
  for (const ep of WORKLOAD_ENDPOINTS) {
    await sendRequest(port, ep);
  }

  console.log(`Running FoundIt API Load Tests on port ${port} (Gemini external API mocked)...\n`);

  const results = [];
  for (const tier of LOAD_TIERS) {
    process.stdout.write(`Running ${tier.name} Load (${tier.concurrency} concurrent VUs for ${tier.durationMs / 1000}s)... `);
    const summary = await runTier(port, tier);
    results.push(summary);
    console.log(
      `Done -> ${summary.totalRequests} reqs | ${summary.rps.toFixed(1)} req/s | p50=${summary.p50Ms.toFixed(1)}ms | p95=${summary.p95Ms.toFixed(1)}ms | err=${summary.errorRate.toFixed(2)}%`
    );
  }

  server.close();

  const mdLines = [
    '# FoundIt — Backend API Load Test Report',
    '',
    '- **Mode:** Express + MySQL integration load test (`GEMINI_API_KEY` disabled to isolate backend & DB performance from external rate limits)',
    `- **Endpoints Tested:** ${WORKLOAD_ENDPOINTS.map((e) => `\`${e.name}\``).join(', ')}`,
    `- **Generated:** ${new Date().toISOString()}`,
    '',
    '## Summary by Concurrency Tier',
    '',
    '| Load Tier | Concurrent VUs | Total Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |',
    '| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |'
  ];

  for (const r of results) {
    mdLines.push(
      `| **${r.tier}** | ${r.concurrency} | ${r.totalRequests} | ${r.rps.toFixed(1)} | ${r.errorRate.toFixed(2)}% | ${r.meanMs.toFixed(1)} | ${r.p50Ms.toFixed(1)} | ${r.p95Ms.toFixed(1)} | ${r.p99Ms.toFixed(1)} |`
    );
  }

  for (const r of results) {
    mdLines.push(
      '',
      `## Endpoint Breakdown — ${r.tier} Load (${r.concurrency} VUs)`,
      '',
      '| Endpoint | Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |',
      '| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |'
    );
    for (const ep of r.perEndpoint) {
      mdLines.push(
        `| \`${ep.name}\` | ${ep.requests} | ${ep.rps.toFixed(1)} | ${ep.errorRate.toFixed(2)}% | ${ep.meanMs.toFixed(1)} | ${ep.p50Ms.toFixed(1)} | ${ep.p95Ms.toFixed(1)} | ${ep.p99Ms.toFixed(1)} |`
      );
    }
  }

  const reportPath = path.join(__dirname, 'load_test_report.md');
  fs.writeFileSync(reportPath, mdLines.join('\n'), 'utf8');
  console.log(`\nFull load test report saved to: ${reportPath}`);
  process.exit(0);
};

main().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});