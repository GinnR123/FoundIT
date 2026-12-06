# Project Update Log

This file records changes made to project files during Codex work. New entries are added whenever project files are modified, added, or removed.

## 2026-12-02

### Project guidance

- Replaced stale `CLAUDE.md` instructions with guidance based on the current full-stack checkout, source styling, frontend API behavior, data contracts, security limits, and verification workflow.

### Project context

- Updated `context.md` to describe the current checkout, backend route filenames, and the frontend's hardcoded API base URL and environment behavior.
- Updated `context.md` to include the current welcome area, narrow-screen navbar behavior, modal/map layering, mobile controls, Insights explanations, and the change-log workflow.

### Frontend polish

- Updated `src/components/Modal.jsx` so dialogs fit short mobile screens, scroll within the viewport, and have a larger close control.
- Raised the modal stacking layer above Leaflet so maps and map controls remain behind open dialogs.
- Increased mobile touch areas for category filters and Finder date/prompt controls in `src/components/FilterBar.jsx` and `src/components/Finder.jsx`.
- Updated `src/components/Insights.jsx` with explanations of OPEN and RESOLVED, the recovery rate calculation, and ETL refresh behavior. Added a no-data message without inventing a refresh timestamp.
- Added a mobile Leaflet touch rule in `src/index.css`.
- Adjusted `src/components/Navbar.jsx` for narrow layouts, placing navigation links on their own row and preventing labels from wrapping.
- Added a brief introduction and a Search reports action to the existing Lost & Found view in `src/App.jsx`; no separate Home page or tab was added.

### Checks

- `npm run lint`, `npm run build`, and `npm test` in `backend/` passed before the final modal stacking, navbar, and welcome-area adjustments. Re-run checks after those later changes for current verification.

## 2026-12-06

### Auth, Privacy, and Terms Acceptance

- Updated MySQL schema and seeds to support Google Sign-In, nullable password hashes, and policy versioning with acceptance timestamps.
- Implemented JWT-based authentication middleware (`requireAuth`, `optionalAuth`) in `backend/src/middleware/authMiddleware.js`.
- Updated `POST /api/auth/register` and `POST /api/auth/google` to enforce policy version acceptance.
- Strengthened validation middleware for item types, email formats, and coordinate bounds.
- Restricted `contact_info` in `GET /api/items` to authenticated owners or admins.
- Enforced owner/admin authorization for item resolution in `PATCH /api/items/:id/resolve`.

### ETL and Insights

- Added `dw_etl_runs` table to track warehouse refresh history.
- Updated `etlService.js` to record run metadata (extracted, rejected, loaded counts).
- Expanded `analyticsService.js` to include `last_refreshed_at`, `by_month`, and `by_year` aggregated warehouse data.

### Photo Metadata Support

- Added `image_url` and `image_public_id` to the `items` schema and updated services/routes to handle these fields.

### Checks

- Added 8 new unit tests to `backend/tests/backend.test.js` covering JWT, privacy stripping, authorization checks, and data validation.
- All 17 backend tests passed (`npm test`).
