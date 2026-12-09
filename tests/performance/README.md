# FoundIt Performance & Stress Testing (Lab 10)

This directory contains the Grafana k6 performance test suite, test plan, raw outputs, and visual evidence for **FoundIt** (commit `a14df6c`).

## Folder Contents

- `performance-test.js` — Executable k6 script testing `GET /api/items` and `GET /api/items/:id/matches?algo=v2`.
- `test-plan.md` — Test objectives, workload design, acceptance thresholds, and recovery procedure.
- `results/` — Raw k6 outputs (`*-results.txt`), JSON exports (`*-summary.json`), and `performance-summary.csv`.
- `evidence/screenshots/` — Terminal and setup screenshots (`01-setup-and-api.png` to `06-recovery.png`).
- `evidence/graphs/` — Comparison charts for response time, throughput, and error rate.

## How to Run

1. Start XAMPP MySQL (port `3307`) with `foundit_db` seeded (32 reports).
2. Start the backend from `backend/`: `npm run dev` (`http://localhost:5000`).
3. From the repository root, run:
   `k6 run tests/performance/performance-test.js`
