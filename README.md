# FoundIt — Community Lost & Found

FoundIt is a full-stack community Lost & Found prototype. The root directory contains the React + Vite frontend; `backend/` contains the Express API, MySQL schema and seed data, ETL job, and backend tests.

## Requirements

- Node.js
- MySQL 8 or compatible MariaDB
- Root frontend dependencies and backend dependencies installed separately

## Local setup

1. Install frontend dependencies from the repository root and start Vite:

   ```bash
   npm install
   npm run dev
   ```

   The frontend is served at `http://localhost:5173`.

2. In a second terminal, configure and start the backend:

   ```bash
   cd backend
   npm install
   ```

   Copy `.env.example` to `.env` and set the local database connection. It currently contains `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=your_mysql_password`, `DB_NAME=foundit_db`, `PORT=5000`, `CLIENT_URL=http://localhost:5173`, and a blank `GEMINI_API_KEY`. Replace the password placeholder with the local MySQL password. Set `DB_PORT=3308` when using an XAMPP instance on port 3308. Keep `.env` local; it is ignored by Git.

3. Create and seed the database, then start the API:

   ```bash
   mysql -h localhost -P 3306 -u root -p < sql/schema.sql
   mysql -h localhost -P 3306 -u root -p < sql/seed.sql
   npm run etl
   npm run dev
   ```

   Substitute your configured port and credentials as needed. The API runs at `http://localhost:5000`; the frontend calls its `/api` routes.

4. Run the backend test suite from `backend/` when needed:

   ```bash
   npm test
   ```

## Main features

- Public Lost & Found feed with type, category, and text filters
- Finder search for open reports, including date ranges
- Leaflet map and user-triggered OpenStreetMap Nominatim location lookup
- Report submission, item details, possible matches, and resolution flow
- Insights view backed by the `dw_` tables and refreshed by the ETL job

## Item response contract

Item API responses use these exact 14 snake_case fields: `id`, `user_id`, `full_name`, `contact_info`, `type`, `title`, `description`, `category`, `location_name`, `latitude`, `longitude`, `status`, `matched_item_id`, and `created_at`. Preserve these names and types when changing the API or database mapping.

## Known limitations

- This is an MVP/demo. The frontend currently sends a demo Bearer value derived from the local session ID; the backend does not verify it as a signed credential or enforce owner/admin authorization on resolve. Do not treat it as production authentication.
- `GET /api/items` currently returns `contact_info` as part of the required 14-field item object. The frontend hides it in public cards, but the API response is public; this is not production privacy protection.
- When the backend is unreachable, the frontend may use localStorage demo data. HTTP error responses are surfaced and do not trigger the mock fallback.
- Finder currently uses the deterministic backend keyword fallback. Gemini integration and evaluation are assigned to Member 3.
- Nominatim geocoding is user-triggered from the browser and sends the entered location text to OpenStreetMap.

## Member 3 Handoff

See [MEMBER3_HANDOFF.md](MEMBER3_HANDOFF.md) for the current routes and contracts, exact local setup, Gemini integration plan, evaluation and load-test plan. The current backend test suite contains 5 tests. Root `npm run lint` checks the frontend only; backend files are globally ignored. Run `npm run build` from the root and `npm test` from `backend/` for the build and backend test checks.
