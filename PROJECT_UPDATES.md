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

## 2026-12-09

### Frontend integration

- Updated `src/services/api.js` to read `VITE_API_BASE_URL`, persist returned JWT sessions, attach Bearer tokens, send policy version `v1.0`, and call authenticated image scan/upload endpoints and `v2` matches.
- Added `src/components/PoliciesModal.jsx` and connected Terms & Privacy from the navbar, footer, and auth modal. Registration requires explicit policy acceptance; first-time Google sign-in can accept and retry.
- Integrated Google Identity Services in `src/components/AuthModal.jsx`. The sign-in flow uses Google's rendered button and safely handles an empty client ID.
- Added the photo workflow in `src/components/ReportModal.jsx`: JPEG/PNG/WebP and 5 MB validation, preview, scan feedback/disclaimer, center crop, replace/remove actions, confirmation for flagged photos, upload, and report metadata submission.
- Added feed/detail photo display, owner/admin resolve visibility, contact privacy messaging, and live open-item `v2` match suggestions with score/reason in `ItemDetailModal.jsx`.
- Updated `src/components/Insights.jsx` for warehouse refresh time and optional monthly/yearly aggregates; improved mobile tap targets and Leaflet resizing/scroll behavior in `App.jsx`, `FilterBar.jsx`, `Navbar.jsx`, `index.css`, and `useLeafletMap.js`.
- Added root `.env.example`, created ignored local `.env`, and updated `.gitignore` to keep local frontend environment files out of Git.

### Google sign-in follow-up

- Verified frontend/backend Google client IDs are both set and match (values intentionally not recorded). Replaced a custom button calling `google.accounts.id.prompt()` with the supported GIS `renderButton()` flow; One Tap prompt is not the programmatic sign-in button flow.

### Checks

- `npm run lint` and `npm run build` passed after the frontend integration and Google sign-in correction.
- `cd backend && npm test`: all 26 tests passed. Test output included Gemini rate-limit fallback messages from the configured backend environment.
- The initial frontend integration did not modify backend source files; the contact visibility follow-up updates the backend item service, schema, migration, and tests.

### Owner-controlled contact visibility

- Added a per-report “Show this contact information publicly” opt-in, off by default, with clear disclosure in the Report form.
- Added `contact_public` to the new database schema and `backend/sql/migration_contact_public.sql` for existing databases. Public item responses expose contact info only for opted-in reports; owner/admin access remains available for private reports.
- Updated the Detail modal’s private-contact guidance to tell finders to submit a FOUND report so the owner can follow up through matching.
- Added backend coverage for public versus private contact visibility.
- Verification after this follow-up: frontend lint/build passed and all 27 backend tests passed. Gemini fallback logs appeared because the backend test environment loaded its configured key.

## 2026-12-10

- During the pre-push scan, aligned the Privacy Policy text with the per-report public contact opt-in. `git diff --check`, `npm run lint`, and `npm run build` passed.
- Rewrote `README.md` to document current environment setup, database migration, auth/privacy/photo features, API contracts, deployment configuration, and verification commands.
- Restored Cloudinary placeholder variables in `backend/.env.example` and aligned the README with the complete backend environment template.
