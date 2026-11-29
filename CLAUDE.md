# FoundIt — Project Rules & Integration Blueprint

## 1. Scope & Tech Stack

- **General community Lost & Found app** — usable in any city or campus, not tied to one location. Branding is "FoundIt — Community Lost & Found". Never reintroduce city-specific references in UI copy, placeholders, or seed data.
- **Frontend-only prototype on `main`** using React, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, and Leaflet (OpenStreetMap).
- On `main`, do NOT create backend servers, Express routes, or SQL files. In the current frontend, sample data lives in `src/data/mockItems.js`; localStorage fallback behavior lives in `src/services/api.js`.
- On `dev`, the repo is a **monorepo**: React frontend at the root + Express + MySQL backend in `backend/`. Wire `src/services/api.js` to the live `foundit-backend` Express REST API on `http://localhost:5000`.

## 2. Git Branching & Integration Workflow

- **`main`**: Frozen strictly for the stable, standalone frontend prototype demo.
- **`dev`**: The default integration branch for Member 2 (`foundit-backend`) and Member 3 (AI & frontend integration). All API wiring, database integration, `Insights` tab, and end-to-end testing happen here.
- **Rules**:
  - Never commit or push experimental or backend-integration changes directly to `main`; always verify the active branch is `dev` (`git checkout dev`) before committing or pushing.
  - Only merge `dev` into `main` once the full-stack app (frontend + MySQL + Gemini Finder + Insights) is end-to-end tested and ready for final submission.

## 3. Design Guardrails (Anti-AI-Slop)

- Editorial civic utility style: warm ivory background (`#F4F3ED`), pure white surfaces (`#FFFFFF`), crisp `1px` borders (`#E4E2DA`), charcoal text (`#1A1918`), muted slate secondary text (`#6B6860`), subtle red accent (`#B91C1C`) for active tabs/indicators.
- Status pills: `LOST` (`#B45309` on `#FEF3C7`), `FOUND` (`#15803D` on `#DCFCE7`), `RESOLVED` (muted gray).
- Square corners (`rounded-none` or `rounded-md`), clear sans-serif typography, clean dividers.
- NEVER add hero banners, gradients, glassmorphism, heavy shadows, floating chatbots, or decorative illustrations.

## 4. Strict Data Contract (Match MySQL Schema)

Every item object exchanged between frontend and backend MUST use these exact 14 snake_case keys (no extra fields, no camelCase):
`id`, `user_id`, `full_name`, `contact_info`, `type` ('LOST' | 'FOUND'), `title`, `description`, `category` (VARCHAR; seed values include 'Wallet / Bag', 'ID / Document', 'Gadget', 'Keys', 'Pet', and 'Other'), `location_name`, `latitude`, `longitude`, `status` ('OPEN' | 'RESOLVED'), `matched_item_id`, `created_at`.

## 5. Modular Backend Architecture (`foundit-backend` — Node.js + Express + MySQL)

Member 2 blueprint for the single Express server + MySQL database (`foundit_db`):

- **Structure**: Single Express server (`PORT=5000`) with thin routes (`src/routes/`) calling modular services (`src/services/`):
  - `authService.js`: User registration & login with `bcrypt` password hashing.
  - `itemService.js`: CRUD & status management for reports.
  - `matchService.js`: Dual-version matching engine (`v1` exact-category baseline; `v2` weighted category, token, location, and date proximity scoring).
  - `aiFinderService.js`: Finder search currently queries open items and uses a deterministic keyword/date filter. Gemini integration is still a Member 3 task; do not claim a Gemini model is active until it is implemented and verified.
  - `etlService.js`: Operational-to-data-warehouse ETL pipeline (`npm run etl`).
  - `analyticsService.js`: Queries `dw_` tables for the `Insights` tab.
- **Security & Standards**:
  - `bcrypt` password hashing (`password_hash` column) — no plaintext passwords in database or logs.
  - Parameterized SQL queries via `mysql2/promise` — zero string-concatenated SQL queries.
  - Server-side input validation and error handling on all trust boundaries.
  - CORS enabled for `http://localhost:5173`.
  - Configured strictly via `backend/.env` (`PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `CLIENT_URL`, `GEMINI_API_KEY`). `DB_PORT` defaults to 3306; use 3308 for the current XAMPP setup when applicable.

## 6. Database Schema (`foundit_db`)

### Operational Tables
- **`users`**: `id` (PK auto-inc), `full_name` (VARCHAR), `email` (VARCHAR UNIQUE), `password_hash` (VARCHAR), `role` (ENUM `'USER'`, `'ADMIN'`, DEFAULT `'USER'`), `created_at` (TIMESTAMP).
  - **`items`** (exact 14 columns): `id` (PK auto-inc), `user_id` (FK to `users.id`, NULLable), `full_name` (VARCHAR), `contact_info` (VARCHAR), `type` (ENUM `'LOST'`, `'FOUND'`), `title` (VARCHAR), `description` (TEXT), `category` (VARCHAR), `location_name` (VARCHAR), `latitude` (`DOUBLE NULL`), `longitude` (`DOUBLE NULL`), `status` (ENUM `'OPEN'`, `'RESOLVED'`, DEFAULT `'OPEN'`), `matched_item_id` (nullable INT), `created_at` (TIMESTAMP). The schema adds indexes on `(status, created_at)` and `(type, status)`.

### Data Warehouse & Analytics (Star Schema)
Logical star schema in the same `foundit_db` database using `dw_` prefixes:
- **`dw_dim_date`**: `date_key` (INT YYYYMMDD PK), `full_date` (DATE), `day_of_week` (VARCHAR), `week_number` (INT), `month_name` (VARCHAR).
- **`dw_dim_category`**: `category_key` (INT PK auto-inc), `category_name` (VARCHAR).
- **`dw_dim_location`**: `location_key` (INT PK auto-inc), `location_name` (VARCHAR), `zone_group` (VARCHAR).
- **`dw_fact_item_reports`**: `fact_id` (PK auto-inc), `source_item_id` (unique source item ID), `date_key` (FK to `dw_dim_date.date_key`), `category_key` (FK to `dw_dim_category.category_key`), `location_key` (FK to `dw_dim_location.location_key`), `item_type` (ENUM `'LOST'`, `'FOUND'`), `report_count` (INT DEFAULT 1), `is_resolved` (TINYINT 0/1), `hours_to_resolve` (DECIMAL NULL), `has_match` (TINYINT 0/1).

### Runnable ETL Script (`npm run etl` -> `src/services/etlService.js`)
- Extracts operational records from `items`.
- Data quality validation: validates required fields, flags invalid dates, normalizes location names/zones.
- Transforms and loads dimension and fact records into `dw_` tables.

## 7. Required REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Requires `full_name`, `email`, `password`; hashes with `bcrypt`; returns `{ id, full_name, email, role }` with HTTP `201` |
| `POST` | `/api/auth/login` | Requires `email`, `password`; verifies with `bcrypt`; returns `{ id, full_name, email, role }` with HTTP `200` |
| `GET` | `/api/items` | List all reports (`ORDER BY created_at DESC`), returning exact 14-key objects |
| `POST` | `/api/items` | Create report (HTTP `201`), returning created 14-key object |
| `PATCH` | `/api/items/:id/resolve` | Mark report as `RESOLVED`, returning updated 14-key object |
| `GET` | `/api/items/:id/matches` | Compare item against open opposite-type reports. `matchService.js` supports `v1` (exact category) and `v2` (default weighted category, token, location, and date proximity); results add `match_score`, `match_reason`, and `scoreBreakdown` |
| `POST` | `/api/ai/search` | Powers Finder page. Accepts `{ query, dateRange }`, queries `items WHERE status = 'OPEN'`, returns `{ item_ids: number[], summary: string }` |
| `GET` | `/api/analytics/insights` | Queries `dw_` warehouse tables; returns aggregated metrics (top lost-item locations, category breakdown, peak days of week, recovery rate) |

## 8. Finder Page (Non-Chatbot Rule)

- **Finder** is a top-level nav view (alongside Lost & Found) — a full-page, editorial search workspace. NEVER build it as a chat-bubble UI, floating widget, or conversational interface.
- UI: heading + subtitle, prompt input with Find Items/Reset buttons, From/To date pickers, one-click prompt chips, status line, and flat list of matching items reusing `ItemCard`.
- Entry point: `searchFinder(query, dateRange = {})` in `src/services/api.js`.
  - Signature & return shape: `(query: string, dateRange?: { startDate?: string, endDate?: string }) => Promise<{ item_ids: number[], summary: string }>`.
  - Never change this signature or return shape — frontend components rely on it. On `dev`, the body changes from localStorage mock to `POST /api/ai/search`.

## 9. Current `dev` Monorepo Setup and Member 3 Handoff

The `dev` branch is a working monorepo: root `src/` is the React/Vite frontend and `backend/` is the Express/MySQL API. Install dependencies in both directories, configure `backend/.env` from `backend/.env.example`, initialize the SQL schema and seed, then run the frontend and backend in separate terminals. See the root `README.md` for commands.

Member 3 owns Gemini integration, empirical evaluation, and load testing; the current scope and commands are in [MEMBER3_HANDOFF.md](MEMBER3_HANDOFF.md). Preserve `POST /api/ai/search` request `{ query, dateRange }`, response `{ item_ids, summary }`, and the deterministic fallback. Insights, API wiring, password form fields, and the ETL-backed analytics page are already present on `dev`.

Current verification snapshot: `backend/sql/seed.sql` inserts 32 items; `backend/tests/backend.test.js` contains 5 tests. Root `npm run lint` is scoped to the frontend and passes; backend files are globally ignored by the root ESLint config. The frontend build and all 5 backend tests also pass.

## 10. Known MVP Limitations

- The frontend's Bearer value is currently a demo session ID, not a signed credential verified by the backend. Resolve authorization is not enforced server-side; do not treat this as production authentication.
- `GET /api/items` returns the 14-field item object including `contact_info`. The UI hides contact details in public cards, but the response itself is public and does not provide production privacy.
- `src/services/api.js` uses localStorage mock data only when a backend fetch fails at the network level. HTTP error responses are surfaced to the UI, not converted into mock success.

## 11. Privacy, Map & Engineering Rules

- Hide `contact_info` on public feed cards; show it only in `ItemDetailModal` to signed-in demo users. This is UI behavior only until backend access control is implemented.
- Never generate fake/random coordinates — keep `latitude: null, longitude: null` unless picked on the map or via browser geolocation.
- Leaflet maps use `circleMarker` (never default icon PNGs). Default view with no coordinates is neutral world `[20, 0]` (zoom 2); `ItemMap` auto-fits bounds (`fitBounds` with padding `[24, 24]`, `maxZoom: 15`) when pins exist. Call `map.invalidateSize()` on modal mount.
- Never store passwords or secrets in `localStorage`.
- Run `npm run build` after changes to verify zero errors (do not run `npm run dev` in blocking terminals).
