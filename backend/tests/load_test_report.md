# FoundIt — Backend API Load Test Report

- **Mode:** Express + MySQL integration load test (`GEMINI_API_KEY` disabled to isolate backend & DB performance from external rate limits)
- **Endpoints Tested:** `GET /api/items`, `GET /api/items/9/matches?algo=v2`, `POST /api/ai/search`, `GET /api/analytics/insights`
- **Generated:** 2026-11-30T01:38:06.457Z

## Summary by Concurrency Tier

| Load Tier | Concurrent VUs | Total Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Light** | 5 | 83 | 11.8 | 0.00% | 348.5 | 1.8 | 2247.1 | 2747.5 |
| **Moderate** | 20 | 1791 | 144.2 | 0.00% | 105.3 | 1.7 | 335.0 | 977.7 |
| **Stress** | 50 | 6883 | 670.1 | 0.00% | 73.4 | 3.1 | 317.2 | 384.0 |

## Endpoint Breakdown — Light Load (5 VUs)

| Endpoint | Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/items` | 21 | 3.0 | 0.00% | 2.1 | 0.8 | 7.4 | 14.3 |
| `GET /api/items/9/matches?algo=v2` | 21 | 3.0 | 0.00% | 2.9 | 1.1 | 15.5 | 16.2 |
| `POST /api/ai/search` | 21 | 3.0 | 0.00% | 1369.3 | 1073.6 | 2721.7 | 2747.5 |
| `GET /api/analytics/insights` | 20 | 2.9 | 0.00% | 3.3 | 1.9 | 11.8 | 16.7 |

## Endpoint Breakdown — Moderate Load (20 VUs)

| Endpoint | Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/items` | 448 | 36.1 | 0.00% | 1.4 | 0.8 | 3.6 | 15.9 |
| `GET /api/items/9/matches?algo=v2` | 448 | 36.1 | 0.00% | 2.0 | 1.1 | 5.7 | 17.3 |
| `POST /api/ai/search` | 448 | 36.1 | 0.00% | 414.8 | 286.9 | 828.8 | 2723.4 |
| `GET /api/analytics/insights` | 447 | 36.0 | 0.00% | 3.0 | 2.0 | 9.0 | 28.0 |

## Endpoint Breakdown — Stress Load (50 VUs)

| Endpoint | Requests | Throughput (req/s) | Error Rate | Mean (ms) | p50 (ms) | p95 (ms) | p99 (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/items` | 1721 | 167.6 | 0.00% | 2.5 | 1.5 | 7.8 | 18.7 |
| `GET /api/items/9/matches?algo=v2` | 1721 | 167.6 | 0.00% | 3.4 | 2.2 | 9.9 | 24.5 |
| `POST /api/ai/search` | 1721 | 167.6 | 0.00% | 282.5 | 275.8 | 374.0 | 510.3 |
| `GET /api/analytics/insights` | 1720 | 167.5 | 0.00% | 5.2 | 3.3 | 14.0 | 37.6 |