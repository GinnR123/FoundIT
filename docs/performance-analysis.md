# FoundIt Lab 10 Performance Analysis

- **Application version:** FoundIt, commit `a14df6c` (14-field item schema)
- **Test period:** December 8–9, 2026
- **Tool and environment:** Grafana k6 v2.4.0 on Windows 11 26H2; AMD Ryzen 5 5600H; 16 GB RAM
- **Test workflow:** `GET /api/items`, then `GET /api/items/:id/matches?algo=v2`
- **Detailed report:** `docs/FoundIt_Lab10_Performance_Testing_Documentation.docx`
- **Test artifacts:** Script, plan, raw results, screenshots, and graphs are under `tests/performance/`

## Results

| Metric | Baseline (1 VU) | Expected load (5 VUs) | Controlled stress (10 VUs) |
| --- | ---: | ---: | ---: |
| Requests | 120 | 600 | 1,200 |
| Average response time | 2.39 ms | 2.64 ms | 2.36 ms |
| p95 response time | 4.42 ms | 4.60 ms | 5.65 ms |
| Throughput | 1.99 req/s | 9.92 req/s | 19.84 req/s |
| HTTP error rate | 0.00% | 0.00% | 0.00% |
| Checks passed | 100.00% | 100.00% | 100.00% |

The test plan’s thresholds were p95 below 1,500 ms, HTTP failures below 1%, and checks above 99%. All three recorded runs met those thresholds. Throughput increased with the number of virtual users, while average latency stayed similar and p95 rose slightly. The recovery verification run also completed with 10 requests, 100% checks, and no HTTP failures.

## Interpretation and limits

These are local measurements on a seeded database with 32 reports. k6, the Express API, and MySQL shared one computer. CPU and memory use were not monitored. The results describe this test setup and do not establish production capacity or performance with a much larger dataset. The test covers API and database requests; it does not measure browser rendering or external Gemini and Nominatim calls.

The small increase in p95 under load is an observation, not proof of a bottleneck. The unpaginated item list and in-memory matching work are areas to investigate if the dataset grows. The current measurements do not show that either caused a problem at 10 virtual users.

## Improvement proposal and retest

No code optimization was implemented or retested during this lab. The proposed follow-up is to add a short-lived cache for repeated v2 match lookups and a suitable composite index for the matching queries. This may reduce repeated scoring and database work as usage and data volume grow; the current small-dataset results do not demonstrate a measurable benefit yet.

To evaluate the proposal, preserve the existing results as the before measurements. After implementation, use the same computer, 32-record dataset, k6 script, 1/5/10 virtual-user workloads, 60-second durations, one-second think time, and acceptance thresholds. Leave 60 seconds between runs. Compare average and p95 latency, throughput, HTTP failures, and checks for each workload. Record CPU and memory if they can be monitored. Report the change as effective only if the comparable retest provides evidence of improvement without regressions.

The improvement is a proposal only; the existing application and test results remain tied to commit `a14df6c`. If testing another project version, rerun the workload and capture new evidence for that commit.
