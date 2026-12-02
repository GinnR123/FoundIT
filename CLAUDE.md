# FoundIt Project Guide

## Project overview

FoundIt is a community Lost & Found application. This checkout contains a React frontend at the repository root and an Express/MySQL API in `backend/`.

## Stack and commands

- Frontend: React 19, Vite 8, JavaScript, Tailwind CSS 4, Lucide React, Leaflet 1.9.
- Backend: Node.js CommonJS, Express 5, MySQL (`mysql2`), bcrypt, dotenv, and `@google/genai` for Finder search.
- Frontend scripts from the root: `npm run dev`, `npm run lint`, `npm run build`, `npm run preview`.
- Backend scripts from `backend/`: `npm run dev`, `npm start`, `npm run etl`, `npm test`.
- The backend uses `backend/.env`; use `backend/.env.example` for variable names. Never copy secrets into source code or documentation.

## Repository layout

- `src/App.jsx`: main view, feed filters, map layout, and modal routing.
- `src/components/`: navigation, feed/cards, Finder, Insights, Leaflet map, and dialogs.
- `src/services/api.js`: frontend API calls and network-failure demo fallbacks.
- `src/data/mockItems.js`: browser demo data.
- `src/hooks/useLeafletMap.js`: shared Leaflet lifecycle and sizing helper.
- `src/index.css`: Tailwind theme tokens and global/map styles.
- `backend/src/routes/` and `backend/src/services/`: API route handlers and application logic.
- `backend/sql/`: operational and warehouse schema plus synthetic seed data.
- `backend/tests/`: backend tests and evaluation/load tooling.
- `context.md`: fuller implementation and limitation notes.
- `PROJECT_UPDATES.md`: chronological log of project-file changes made in Codex work. Update it whenever project files are modified, added, or removed.

## Frontend design and behavior

- Follow the current dark charcoal/black theme, warm beige accent, amber LOST status, green FOUND status, and Work Sans/system font stack in `src/index.css`. Do not use the older ivory/red design described in historic notes.
- Preserve responsive behavior. Check narrow widths as well as desktop, avoid horizontal overflow, and keep touch controls comfortable on mobile.
- Shared dialogs use `src/components/Modal.jsx`; its overlay must remain above Leaflet layers and controls.
- Use `useLeafletMap` for map setup/cleanup. Call its `invalidateSize()` helper when a map becomes visible or changes size. Do not fabricate coordinates; use saved coordinates, a user-selected pin, browser geolocation, or the existing explicit geocoding action.
- Keep Finder as a search page, not a chat interface. Do not add Google OAuth, photo uploads, trend charts, or AI photo warnings as placeholders; these are possible future Capstone scope, not current features.
- Keep loading, empty, and error feedback clear. Insights are aggregated warehouse data refreshed by the backend ETL; the current API does not provide an exact refresh timestamp.

## Data and API contracts

- Preserve the 14-field item shape and snake_case names: `id`, `user_id`, `full_name`, `contact_info`, `type`, `title`, `description`, `category`, `location_name`, `latitude`, `longitude`, `status`, `matched_item_id`, `created_at`.
- `type` is `LOST` or `FOUND`; `status` is `OPEN` or `RESOLVED`.
- The frontend currently uses `http://localhost:5000/api` directly in `src/services/api.js` and `src/components/Insights.jsx`. Do not assume `VITE_API_BASE_URL` is consumed.
- Finder uses `POST /api/ai/search` with `{ query, dateRange }` and expects `{ item_ids, summary }`. Preserve this contract and the existing deterministic/local fallback behavior.
- Other current routes include auth register/login, item list/create/resolve, item matches, and analytics insights. Check the route/service source before changing any contract.

## Security and known limits

- The browser stores a demo session in localStorage and sends its user ID as a Bearer value. The backend does not verify a signed credential or enforce owner/admin authorization for resolve.
- `GET /api/items` includes `contact_info`; UI hiding is not API access control. Do not describe this pilot as production-secure or expose contact information in public-facing UI.
- Offline behavior is partial: some API network failures use browser demo data/localStorage; Insights still requires the API. HTTP errors are generally surfaced rather than treated as offline success.
- Use synthetic data for development. Do not store passwords or secrets in localStorage, logs, or documentation.

## Change and verification workflow

- Read the relevant source files before editing and follow existing component patterns.
- Keep frontend-only changes out of `backend/` unless the task explicitly requests backend work. Preserve schema and API contracts unless explicitly asked to change them.
- Update `PROJECT_UPDATES.md` in the same task whenever project files are modified, added, or removed.
- For frontend changes, run `npm run lint` and `npm run build` from the root when feasible. For backend changes, run `npm test` from `backend/`. Report checks that could not be run.
- Avoid overwriting unrelated working-tree changes. Review `git status` before and after edits.
