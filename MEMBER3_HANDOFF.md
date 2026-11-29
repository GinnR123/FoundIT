# Member 3 Handoff — FoundIt (`dev`)

## 1. Project Snapshot & Repo Layout

FoundIt is a community Lost & Found monorepo. The repository root contains the Vite + React app (`src/`); `backend/` contains the Express API, MySQL/MariaDB schema, and ETL/data warehouse.

- Current branch checked: `dev`. Continue work on `dev`; `main` is frozen and must not be changed directly.
- Frontend API client: `src/services/api.js`; backend entry: `backend/src/server.js`.
- MySQL pool uses `DB_PORT` (defaults to `3306`) and has `connectionLimit: 10`.
- The schema has composite indexes for `(status, created_at)` and `(type, status)`. The error middleware returns generic text for unexpected 500s and logs the server-side error.
- `backend/sql/seed.sql` inserts 32 items. The current test file contains 5 tests; latest run passed 5/5. Frontend production build passed. Root `npm run lint` is scoped to the frontend; backend files are globally ignored.
- The live API and ETL were previously exercised by the team; repeat the local setup below before relying on a fresh checkout. The checked-in automated tests do not test live MySQL endpoints or Gemini.

## 2. Local Setup Checklist (Exact Commands)

From an existing clone, update the intended branch:

```bash
git switch dev
git pull
```

Install dependencies at the repository root and in `backend/`:

```bash
npm install
cd backend
npm install
```

In PowerShell, create the backend environment file and edit the values as needed:

```powershell
Copy-Item .env.example .env
```

`backend/.env.example` currently defines `PORT=5000`, `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=your_mysql_password`, `DB_NAME=foundit_db`, `CLIENT_URL=http://localhost:5173`, and a blank `GEMINI_API_KEY=`. Replace the password placeholder with the local MySQL password; use `DB_PORT=3308` for an XAMPP server configured on 3308. Keep `backend/.env` local; `.gitignore` excludes it.

From the `backend/` directory, import schema first, then seed data. Use the configured port and credentials; the commands below use the example port:

```bash
mysql -h localhost -P 3306 -u root -p < sql/schema.sql
mysql -h localhost -P 3306 -u root -p < sql/seed.sql
npm run etl
npm test
npm run dev
```

In a second terminal, from the repository root:

```bash
npm run dev
```

The Vite app uses `http://localhost:5173`; the Express server defaults to `http://localhost:5000`; the database example uses port `3306`. The seed script contains 32 item rows. The current backend test command is `node --test tests/backend.test.js`; it runs 5 tests. The route code returns 200 for successful GET/login/resolve/search/insights requests and 201 for registration/item creation. No 304 caching behavior is implemented in the route code, so do not use 304 as a baseline expectation.

Routes to smoke-check after setup: `GET /api/items`, `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/items`, `PATCH /api/items/:id/resolve`, `GET /api/items/:id/matches`, `POST /api/ai/search`, and `GET /api/analytics/insights`.

## 3. Non-Negotiable Contracts & Guardrails

Preserve the existing routes and their JSON contracts:

- `POST /api/auth/register` — body `{ full_name, email, password }`; returns `{ id, full_name, email, role }` with status 201.
- `POST /api/auth/login` — body `{ email, password }`; returns `{ id, full_name, email, role }` with status 200. Backend roles are currently `USER` / `ADMIN`.
- `GET /api/items` — JSON array ordered by `created_at DESC`.
- `POST /api/items` — requires `type`, `title`, `description`, `category`, `location_name`, `contact_info`; returns the created item with status 201.
- `PATCH /api/items/:id/resolve` — returns the updated item; unknown IDs return 404.
- `GET /api/items/:id/matches` — JSON array of opposite-type, open candidates with `match_score`, `match_reason`, and `scoreBreakdown` added by the current match service. Optional `?algo=v1`; otherwise the route selects `v2`.
- `POST /api/ai/search` — request `{ query, dateRange }`, where `dateRange` may contain `startDate` and `endDate`; response exactly `{ item_ids: number[], summary: string }`. `src/services/api.js` and Finder depend on this contract.
- `GET /api/analytics/insights` — `{ totals: { total_reports, open_count, resolved_count, recovery_rate_percent }, by_category, top_locations, by_day_of_week }`.

Every item response must keep these exact 14 snake_case fields: `id`, `user_id`, `full_name`, `contact_info`, `type`, `title`, `description`, `category`, `location_name`, `latitude`, `longitude`, `status`, `matched_item_id`, `created_at`. Do not rename, remove, or change their types.

Known MVP limitations: the frontend sends `Bearer <session id>` but the backend does not verify it as a signed credential or enforce owner/admin authorization on resolution. `GET /api/items` includes `contact_info` publicly as part of the 14-field contract. Preserve the existing flows, but do not represent these as production-grade authentication or privacy.

## 4. Member 3 Scope & Action Plan

### Task A — Gemini AI Integration (`backend/src/services/aiFinderService.js`)

The current `searchOpenItems(query, dateRange)` first selects only `OPEN` items from MySQL, applies optional date bounds, then calls `deterministicKeywordSearch(items, query)`. The Gemini integration placeholder is in that service; preserve the function and `{ item_ids, summary }` response interface. Add the official `@google/genai` SDK in `backend/` and use `GEMINI_API_KEY` from the environment. Ask for structured JSON output, then validate every returned ID against the live open rows passed to the search. On missing key, timeout, rate limit, or invalid output, fall back to `deterministicKeywordSearch`. Add unit tests with a mocked SDK/client so `npm test` never consumes API quota.

### Task B — Empirical AI Search Evaluation

Compare the deterministic keyword baseline and Gemini on 15–20 fixed queries: exact phrases, semantic synonyms, vague descriptions, typos, and zero-match negatives. Record expected relevant IDs, returned IDs, precision/recall or accuracy, false positives, and latency. Keep the same dataset and query set for both systems and report failures as well as wins.

### Task C — Three-Tier Load Testing & Safe Optimization

Benchmark Light, Moderate, and Stress concurrency against the key HTTP routes, recording latency percentiles, throughput, and errors. Keep Gemini calls separate or mocked during load tests to avoid external quotas and isolate application capacity. If measurements show a bottleneck, consider pool `connectionLimit` (currently 10), short-lived caching for analytics, or batching ETL writes; measure each change and preserve the existing response contracts.

## 5. Pre-Push Verification Checklist for Member 3

From the repository root, run the frontend checks:

```bash
npm run lint
npm run build
```

From `backend/`, run:

```bash
npm test
```

Before pushing, confirm the local secret file is ignored:

```bash
git check-ignore backend/.env
```

Current note: root `npm run lint` checks the frontend only and passes; it does not lint backend files. Do not commit `.env`, alter the item/API contracts, or push to `main`.
