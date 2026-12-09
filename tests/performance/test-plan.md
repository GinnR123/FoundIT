# Performance Test Plan — FoundIt (Lab 10)

| Test Plan Component          | Details                                                                                                                    |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| **Application & Commit**     | FoundIt (`a14df6c`, 14-field item schema)                                                                                  |
| **Environment**              | Windows 11 26H2, AMD Ryzen 5 5600H, 16 GB DDR4-3200, Node.js + Express 5, MySQL (`foundit_db`, port `3307`, 32 records)    |
| **Testing Tool**             | Grafana `k6.exe v2.4.0` running on the same local host                                                                     |
| **Test Objective**           | Evaluate latency, throughput, reliability, and post-stress recovery of FoundIt's report-browsing and v2 matching workflow. |
| **Selected Workflow**        | `GET /api/items` -> extract an `OPEN` report `id` -> `GET /api/items/:id/matches?algo=v2`                                  |
| **Workload Tiers**           | **Baseline:** 1 VU (60s) \| **Expected Load:** 5 VUs (60s) \| **Controlled Stress:** 10 VUs (60s), all with 1s think time  |
| **External Dependency Mode** | External Gemini AI search and OpenStreetMap Nominatim routes excluded to isolate Express + MySQL performance               |
| **Acceptance Criteria**      | `p(95) < 1500 ms`, `http_req_failed < 1.00%`, business `checks > 99.00%`                                                   |
| **Stopping Conditions**      | Auto-abort if HTTP failure rate exceeds `10%` over `15s`, or manual stop on DB errors / host unresponsiveness              |
| **Recovery Procedure**       | Stop load, rest 60s, and run a 5s, 1-VU verification check (`recovery-results.txt`)                                        |
