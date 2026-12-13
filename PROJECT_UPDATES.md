# Project Update Log

This file records changes made to project files during Codex work. New entries are added whenever project files are modified, added, or removed.

## 2026-12-13

### Responsive mobile and desktop layout

- Added swipeable category, status, and Finder preset rows; responsive Finder search/date controls; a mobile List/Map switch with persistent return-to-list controls in both inline and expanded map views; and a compact mobile onboarding guide button.
- Kept the Leaflet map mounted when hidden on mobile and invalidate its size after it becomes visible. Desktop keeps the existing two-column feed/map layout.
- Improved report-card title and photo sizing, hid the redundant mobile hero search button, and added footer breathing room for floating badges.
- Verification: `git diff --check` and `npm run build` passed. Browser viewport checks remain manual.

### Sign-in and registration modal

- Placed Google sign-in below the email form with a conventional “or” divider, adjusted the Google button to the light outline theme, and set the wrapper color scheme to light to address the white iframe surround seen in Chromium browsers.
- Made sign-in/create-account labels consistent, combined registration policy acceptance and the policy link, added a password visibility toggle and Google-registration hint, and set an eight-character minimum for newly registered passwords in both frontend and backend validation.
- Preserved the existing Google OAuth policy-acceptance flow.

### Favicon

- Replaced the default SVG favicon with the supplied FoundIt PNG icon and removed the unreferenced old favicon asset.
- Added `AI_CHAT_MIGRATION_MEMORY.md` with current project architecture, essential file paths, deployment state, recent decisions, and unresolved follow-ups for chat migration. It contains no environment secret values.

### Terms, privacy, and safety guidance

- Reworked `PoliciesModal.jsx` into keyboard-navigable Terms, Privacy, and Safety Rules tabs with concise sections and safety callouts, using the existing accessible modal shell.
- Added anti-scam and safer-handoff guidance, and disclosures for Google sign-in, Cloudinary, OpenStreetMap/Nominatim, and optional Gemini processing.
- Corrected statements to match the current app: account sign-in does not verify real-world identity; report pins may be visible; report deletion is soft deletion; Cloudinary images are not currently removed automatically on report deletion; self-service account deletion is not available.

### Community-wide wording

- Replaced school/campus-specific product copy and mock/demo reports with general community locations and language. Updated sample-search examples to residential/public places.
- Changed the user-facing area label from “Academic area” to “Public building or service.” The `ACADEMIC` enum remains only as a legacy database/API value so existing production data does not require an immediate schema migration.
- Verification: `git diff --check` passed; tests were not run.

### Automatic Insights refresh

- The backend now schedules a debounced warehouse ETL refresh after report creation, edits, resolution, and soft deletion. Concurrent changes are coalesced and an in-progress refresh is rerun if more changes arrive.
- The administrator manual refresh endpoint shares the same refresh coordinator.
- The Insights page reloads aggregates on entry, when the tab regains focus, and every 30 seconds while visible, so other browsers see refreshed results without a hard reload.
- `npm run etl` remains the initial/manual recovery command. The ETL still scans the full active report set; this is suitable for the current small pilot and may need an incremental ETL if report volume grows substantially.
- Verification: `git diff --check` passed. Tests were not run.

## 2026-12-12

### Deployment instructions

- Added `DEPLOYMENT_GUIDE.txt` with beginner Windows steps for GitHub, Railway API/MySQL, Netlify, environment variables, schema import, admin setup, and optional integrations.
- Linked the deployment guide from the main README and documented the known public-demo security and seed-data cautions.

### Tab-scoped sign-in

- Moved login sessions from `localStorage` to `sessionStorage`: refreshes keep the user signed in, closing the tab clears that tab's session, and separate tabs can use separate accounts.
- Clear the legacy persistent session key when the updated app starts; report drafts remain stored separately.

### Integration fixes after teammate update

- Fixed multipart parsing of `contact_public` so the string `false` cannot accidentally make contact information public.
- Made the edit photo upload optional, restored required-field validation, and checked report ownership before uploading to Cloudinary. Old image assets are removed after a successful replacement/removal; failed updates clean up newly uploaded assets when possible.
- Restricted `POST /api/analytics/refresh` to authenticated administrators and connected the Insights action to the shared API client so it sends the session token.
- Fixed card thumbnail button nesting, lint errors, the Davao default map view, and onboarding completion behavior.
- Kept report drafts usable when browser storage is unavailable and scrubbed contact information from drafts already saved in localStorage.
- Verification: frontend lint/build passed, backend tests passed 27/27, and `git diff --check` passed (README line-ending warning only).

### UX and Demo-Readiness Features

- Added click-to-zoom photo lightbox in `ItemDetailModal.jsx` and `ItemCard.jsx` for close inspection of item details.
- Implemented One-Click "Refresh Insights" functionality:
  - Backend: Added `POST /api/analytics/refresh` in `analyticsRoutes.js` to trigger the warehouse ETL process.
  - Frontend: Added "Refresh Data" button with loading state and live success feedback on the Insights page.
- Added Auto-Save Report Draft: Created `useReportDraft` hook and integrated it into `ReportModal.jsx` to preserve form progress in `localStorage`.
- Enhanced Map visualization:
  - Custom SVG markers in `ItemMap.jsx` color-coded by status (Lost=Red, Found=Green, Resolved=Gray).
  - Added Map Legend in the bottom-right corner for quick status reference.
  - Visual highlight for the selected item marker.
- Added "Essentials Only" filter: One-click toggle in `FilterBar.jsx` to filter for high-priority items (wallets, keys, phones, etc.) client-side.
- Added Keyboard Shortcuts:
  - `/` to focus the search input.
  - `Escape` closes the topmost modal or lightbox.
- Added `/` search hint in `FilterBar.jsx` input placeholder.

### Coordinate Normalization & Map Fixes

- Added `worldCopyJump: true` to `useLeafletMap.js` so panning across the globe keeps pins and clicks aligned.
- Added `wrapCoords` helper in `ReportModal.jsx` using `L.latLng([lat, lng]).wrap()` to normalize longitudes into [-180, 180] and round to 6 decimal places before saving form state.

## 2026-12-11

### Frontend UX Enhancements

- Added 4-step interactive Onboarding Guide walkthrough modal (`src/components/OnboardingModal.jsx`) that auto-opens for first-time visitors (tracked in `localStorage` under `foundit_onboarding_seen`).
- Added a `?` (Help/Guide) icon button to `Navbar.jsx` to replay the onboarding guide anytime.
- Added a "My Reports" filter tab to `App.jsx` that filters the report feed client-side by logged-in user ID and prompts to sign in when unauthenticated.
- Added a "Reset View" button to the Leaflet map in `ItemMap.jsx` to smoothly snap the map back to the initial bounding box.
- Added native relative time formatting (`src/utils/time.js`) to `ItemCard.jsx` displaying human-readable timestamps ("Just now", "X minutes ago", "X hours ago", "X days ago") with full timestamp on hover title.

### Cross-tab report freshness

- The Lost & Found feed reloads reports when its browser tab regains focus and polls every 15 seconds while visible, so edits/deletions made from another account appear without a manual page reload.
- Transient refresh failures preserve the current feed and show that an automatic retry will happen.

## 2026-12-10

### Report form and Insights

- Reworked the report dialog into clearer sections, moved the title ahead of the description, and added a full-screen map option for precise pin placement.
- Added broad report area types and generalized area analytics. Insights now uses compact bars, includes zero-count weekdays, explains that the resolved rate does not confirm item recovery, and combines area groups with fewer than three reports into a privacy-preserving “Other / hidden groups” row.
- Updated warehouse ETL to carry area type into analytics and exclude soft-deleted reports; refresh the warehouse to include report changes in Insights.
- Centralized user-facing category names and added Clothing & accessories while preserving compatibility with existing stored category values.

### Owner report management

- Added owner/admin report editing and soft deletion. Deleted items are hidden from feed results and removed from warehouse facts during ETL refresh.
- Added an existing-database migration for the `deleted_at` field.
- Added an edit dialog and owner/admin actions in report details; delete requires confirmation.
- Editing is limited to report text, category, location name, broad area type, and contact settings; image and map coordinates are not editable in the current dialog.

### Category labels

- Added familiar category labels and a Clothing & accessories option, shared by report creation, feed filters, and Insights. Existing stored category values remain valid.

### Cleanup and safety

- Removed the Sample accounts shortcuts from the sign-in dialog because their hardcoded credentials did not match the SQL seed users.
- Restricted localStorage mock API fallbacks to Vite development mode so production never silently accepts mock sign-ins or saves reports only in the browser.
- Removed unreferenced Vite starter SVG assets; retained project docs, test evidence, synthetic seed data, and the unused custom hero image pending confirmation that it is disposable.
- Updated the browser page title and README to reflect the current app and area-type report field.
- Polished navbar utility links and signed-in profile alignment, simplified the Terms & Privacy dialog, and refined sign-in/register layout and Google button language/shape.
- Declared k6's injected `__ENV` global so the existing performance script passes the project-wide ESLint scan.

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
