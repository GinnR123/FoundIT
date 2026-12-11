# FoundIt Project Context

Reviewed: 2026-12-11

This document describes the implementation present in this repository at review time. Dependencies and generated build output are excluded. Never put credentials or secrets here.

## 1. Project overview

FoundIt is a community Lost & Found application. This repository contains a React/Vite frontend at the root and a Node/Express API backed by MySQL in backend/. People can browse and filter lost/found reports, search open items, create reports, view locations and possible matches, sign in, mark reports resolved, and view warehouse-based Insights.

## 2. Technology stack

- Frontend: React 19, Vite 8, JavaScript ES modules, Tailwind CSS 4, Lucide React, Leaflet 1.9, OpenStreetMap tiles.
- Backend: Node.js CommonJS, Express 5, mysql2/promise, dotenv, cors, bcrypt, @google/genai.
- Database: MySQL operational tables and a small star-schema warehouse in foundit_db.
- Tests: Node built-in test runner and assert.
- External services: Gemini for semantic Finder search when configured; OpenStreetMap tiles and Nominatim geocoding.
- Root scripts: dev, build, lint, preview. Backend scripts: start, dev, etl, test.

## 3. Project structure

- README.md: main setup, integration notes, API contract, limitations.
- CLAUDE.md: current engineering guide for this full-stack checkout, source styling, contracts, limitations, and verification workflow.
- package.json, package-lock.json: frontend dependencies and scripts.
- vite.config.js, eslint.config.js, index.html: Vite, lint, and browser entry.
- public/: app favicon.
- src/main.jsx, src/App.jsx, src/index.css: React entry, application state/layout, global styles.
- src/services/api.js: API client, session handling, localStorage fallback, Finder fallback, geocoding.
- src/data/mockItems.js: browser demo users and report examples.
- src/hooks/useLeafletMap.js: shared Leaflet map setup and cleanup.
- src/components/: Navbar, filters, feed/cards, map, report/detail/auth modals, Finder, Insights, guide, shared Modal.
- src/assets/: custom image assets.
- backend/src/server.js: Express app, CORS, route mounting.
- backend/src/config/db.js: MySQL connection pool.
- backend/src/routes/: authRoutes.js, itemRoutes.js, matchRoutes.js, aiRoutes.js, analyticsRoutes.js.
- backend/src/middleware/: required-field validation and JSON error handler.
- backend/src/services/: authentication, item, matching, Finder, ETL, analytics.
- backend/sql/schema.sql, seed.sql: operational/warehouse schema and synthetic sample data.
- backend/tests/backend.test.js: unit tests.
- backend/tests/evaluateSearch.js and search_evaluation_report.md: search quality evaluation tool and historical output.
- backend/tests/loadTest.js and load_test_report.md: API load tool and historical output.
- backend/README.md and FRONTEND_HANDOFF.txt: setup and historical handoff.
- backend/.env.example: backend environment variable names. A local backend/.env exists; its values were not inspected or copied.

## 4. System architecture

The browser loads items from GET /api/items into App state. The API client attaches an Authorization Bearer value from the local browser session, but the backend does not validate it. Report creation, login/registration, resolve, and Finder call their corresponding routes. Express routes call service modules, which use parameterized mysql2 queries. Errors flow to centralized middleware.

When a browser API request fails at the network level, api.js uses demo/localStorage behavior for several operations. HTTP errors are surfaced rather than turned into mock successes. Insights calls the API directly and has no localStorage fallback. Leaflet places markers only where latitude and longitude exist. A user can manually pin a location, use browser geolocation, or explicitly search Nominatim.

The ETL copies and standardizes operational reports into dw\_ tables. Insights reads those warehouse tables; new or changed reports are not reflected in metrics until ETL runs again.

## 5. Existing features and implementation status

Implemented:

- Lost & Found feed with text search, Lost/Found tabs, category filters, empty states, and expandable map.
- Report details, contact display for signed-in browser sessions, and possible-match display for reports with matched_item_id.
- Report creation with required-field checks, optional map pin, browser geolocation, and user-triggered Nominatim lookup.
- Login and registration using the API, with browser mock behavior when the backend is unreachable.
- Finder page with prompt chips, date filters, and relevance-ranked open items.
- Gemini semantic Finder search in backend/src/services/aiFinderService.js. It validates returned IDs against open database rows and falls back to deterministic keyword search when no API key is configured or Gemini errors, times out, or returns invalid data. Optional runtime variables GEMINI_MODEL and GEMINI_TIMEOUT_MS are supported.
- Matching v1 exact-category baseline and v2 weighted category, Jaccard keyword overlap, location/distance, and date proximity.
- Insights totals, recovery rate, category counts, top five locations, and weekday counts.
- Repeatable/upserting ETL with extracted, rejected, and loaded counts.
- Backend unit tests covering matching, validation middleware, and Finder Gemini/fallback behavior.

Partial limitations:

- Password verification and bcrypt hashing exist, but there is no signed token/session verification middleware. The frontend Bearer value is a user ID. The backend does not enforce owner/admin permission on resolve; the check is only in the UI.
- GET /api/items returns contact_info publicly. The UI hides it on feed cards but shows it to any signed-in client; this is not an API privacy control.
- The detail modal requests suggestions only when matched_item_id is already non-null. Open reports without a prefilled match do not automatically show dynamic matches there.
- The sign-in dialog no longer exposes sample-account shortcut buttons. The SQL seed remains synthetic for local/demo setup.
- Offline fallback is partial: getItems returns static mock data when the backend is unreachable, while mutations use localStorage. Insights still requires the API.
- ETL assigns the constant Main Campus zone_group to every location.
- Server validation checks required fields, but does not comprehensively validate types, formats, coordinates, or authorization.
- Root README's XAMPP instructions use MySQL port 3307, while backend/.env.example defaults DB_PORT to 3306. Configure the actual local port.

## 2026-12-10 cleanup update

- Report records now include an `area_type` classification used for generalized Insights; existing databases need `backend/sql/migration_area_type.sql`, then an ETL refresh.
- Frontend localStorage mock fallbacks are restricted to Vite development mode; production errors surface rather than silently using browser-only data.
- Sample account shortcuts were removed because their hardcoded credentials did not match the SQL seed.

## 6. Database structure

Operational tables in backend/sql/schema.sql:

- users: id primary key, full_name, unique email, password_hash, role USER/ADMIN, created_at.
- items: the 14-field API contract: id, user_id, full_name, contact_info, type (LOST/FOUND), title, description, category, location_name, latitude, longitude, status (OPEN/RESOLVED), matched_item_id, created_at. user_id references users.id and becomes NULL if that user is deleted. Indexes support status/date and type/status queries. matched_item_id is nullable and has no declared foreign key.

Warehouse tables:

- dw_dim_date: date_key (YYYYMMDD), full_date, day_of_week, week_number, month_name.
- dw_dim_category: category_key, unique category_name.
- dw_dim_location: location_key, unique location_name, zone_group.
- dw_fact_item_reports: fact_id, unique source_item_id, dimension keys, item_type, report_count, is_resolved, hours_to_resolve, has_match. Dimension keys reference warehouse dimensions.

backend/sql/seed.sql labels the data synthetic. It inserts four users and 32 reports: four resolved linked pairs plus open candidate reports. Browser mock data is separate and smaller.

## 7. API documentation

All paths below are under /api. Routes and services define the precise response objects.

- POST /auth/register: body full_name, email, password. Returns public user fields id, full_name, email, role (201).
- POST /auth/login: body email, password. Returns the same public user fields (200).
- GET /items: item rows newest first using the 14-field contract.
- POST /items: requires type, title, description, category, location_name, contact_info; optional coordinates, user_id, and full_name. Returns inserted item (201).
- PATCH /items/:id/resolve: changes status to RESOLVED and returns the item. No server-side caller authorization.
- GET /items/:id/matches?algo=v1|v2: defaults to v2; returns opposite-type OPEN candidate rows with match_score, match_reason, scoreBreakdown. v1 uses 1.0 for exact category; v2 scores 0-100.
- POST /ai/search: body query and optional dateRange.startDate/endDate. Returns { item_ids: number[], summary: string }; only OPEN items are considered.
- GET /analytics/insights: totals (total_reports, open_count, resolved_count, recovery_rate_percent), by_category, top_locations, by_day_of_week.

Errors are JSON with an error field. Server errors are logged and returned as a generic internal error.

## 8. Authentication and security

Passwords are hashed with bcrypt (10 rounds) and checked with bcrypt.compare. Variable SQL values use placeholders. CORS defaults to the configured client origin, normally localhost:5173. Server errors avoid exposing internal exception details.

This is a pilot/demo security posture: there is no signed access token, server session, or server authorization; public item listing includes contact_info; the browser stores the demo session in localStorage. Do not treat UI checks or the Bearer user ID as security controls. Use synthetic data only.

## 9. Environment and setup

Install Node.js/npm and MySQL. Install dependencies from both the repository root and backend using npm install. Copy backend/.env.example to backend/.env and configure:

- PORT: API port, normally 5000.
- DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME: MySQL connection settings; code defaults to localhost:3306, root, blank password, foundit_db.
- CLIENT_URL: allowed browser origin, normally http://localhost:5173.
- GEMINI_API_KEY: optional, enables Gemini semantic Finder search; keyword fallback works without it.
- GEMINI_MODEL and GEMINI_TIMEOUT_MS: optional service overrides not listed in .env.example.

Import backend/sql/schema.sql, then backend/sql/seed.sql. From backend run npm run etl. Start the API from backend with npm run dev and start Vite from the root with npm run dev. The frontend API origin is hardcoded as http://localhost:5000/api in src/services/api.js and src/components/Insights.jsx. VITE_API_BASE_URL is not read by the current code, so production configuration in .env.production does not redirect these requests. No root environment files were present in this checkout during review. Restart Vite after changing Vite environment values. Note that the current frontend does not read VITE_API_BASE_URL. See README.md for the documented hosted build/preview path.

## 10. Current development status

At review, this checkout was on branch main at commit a445b7a (Delete backend/FRONTEND_HANDOFF.txt). Git status showed context.md as untracked before this update; no other tracked modifications were reported. This context document was already present as an untracked file and is being updated in place. The backend frontend handoff file is absent from this checkout.

Historical backend/tests reports record a search evaluation on 24 open rows and 18 queries, reporting 100% Gemini mean precision/recall/F1 on that dataset. A recorded API load report shows zero errors in its light/moderate/stress run; its harness disabled Gemini calls to isolate Express/MySQL. These are prior measurements, not guarantees. No tests, build, database connection, or live API check was performed for this review.

## 11. Design and UI guidelines

Current CSS uses a dark charcoal/black interface, warm beige accents, muted gray text, thin borders, amber LOST and green FOUND status colors, and Work Sans with system fallbacks. Tailwind tokens are in src/index.css. Layout uses a sticky navigation, centered content, responsive feed/map split, compact headings, cards, and modals. Reduced-motion preferences are respected. Map tiles are styled grayscale/dark; missing coordinates are not fabricated.

CLAUDE.md now reflects the current source styling and project structure. Follow the source design tokens unless intentionally redesigning.

## 12. Recent frontend and documentation updates

- The existing Lost & Found view includes a short welcome description and a Search reports action that opens Finder. There is no separate Home page or tab.
- The navbar wraps its navigation onto a dedicated row at narrow widths to prevent clipping. Check the header around 360px to 768px as well as desktop widths.
- Shared dialogs use a high stacking layer above Leaflet maps and controls. They fit within short mobile viewports and retain scrollable content and visible actions.
- Mobile filter and Finder controls have larger touch targets. The Insights view explains OPEN and RESOLVED, the recovery-rate calculation, and ETL refresh behavior; it does not claim an exact refresh time.
- `PROJECT_UPDATES.md` is the chronological record of project changes made during Codex work. Update it alongside `context.md` and other project files when changes are made.

## 13. Team plan and implementation status

The team's current subject plan is documented in `foundit_context_update.md` (provided from the Downloads folder) and summarized here. Treat it as planned scope, not proof that a feature is already implemented. Update this section as work lands.

Planned features:

- Authentication and privacy: signed JWTs, Google ID-token verification, policy acceptance, authenticated report creation, owner/admin resolve authorization, and hiding contact information from unauthenticated item-list responses.
- Terms and Privacy Policy views plus required acceptance on registration and first-time Google sign-in.
- Insights/ETL: add ETL run metadata and return refresh time, monthly and yearly aggregates alongside existing metrics.
- Photos: Cloudinary uploads with authenticated upload route, file type/size checks, and `image_url`/`image_public_id` fields, expanding the current item contract from 14 to 16 fields.
- Optional AI image warning after photo upload works, with timeout/fallback behavior that does not block report submission.
- Frontend: continue mobile polish and connect the existing v2 match endpoint to detail views for open reports.

Team plan branch ownership: Member 1 owns root frontend and integration; Member 2 owns authentication, policy, security, and analytics backend/database work; Member 3 owns Cloudinary and optional AI image scanning. The plan calls for separate feature branches and lint/build/backend tests before merges to `main`. Confirm exact API and data contracts across members before parallel implementation.

The earlier implementation-status notes above describe the pre-integration checkout. The latest verified status is recorded below.

## 14. Current integration status (2026-12-09)

This section supersedes older implementation-status and API/environment notes above where they conflict.

- Frontend auth consumes `{ token, user }` from login, registration, and Google sign-in, persists the JWT in the browser session, and sends it as `Authorization: Bearer <token>`. Registration sends `policyVersion: "v1.0"`; first-time Google users are prompted to accept policy and retry.
- Google Sign-In uses the Google Identity Services rendered button. The frontend reads `VITE_GOOGLE_CLIENT_ID`; root `.env` is local/ignored and `.env.example` documents the setting. Restart Vite after changing Vite environment values.
- Root frontend API calls read `VITE_API_BASE_URL`, falling back to `http://localhost:5000/api`.
- Item list privacy and resolve authorization are enforced by the merged backend: unauthenticated/non-owner results have `contact_info: null`; only the owner or an ADMIN may resolve an item. The frontend displays an appropriate contact prompt and shows the resolve action only to the owner/admin.
- The item contract includes `image_url` and `image_public_id`. Authenticated upload/scan routes accept multipart field `image`; the frontend validates JPEG/PNG/WebP up to 5 MB, previews and scans photos, supports a center crop, and requires explicit confirmation for flagged images. Cloudinary stores image binaries; the item row stores URL/public ID metadata.
- Item reports include `contact_public` (default false). The API returns contact details to anyone only when the owner opted into public visibility; otherwise only the owner/admin sees them. Existing databases need the one-time `backend/sql/migration_contact_public.sql` migration; fresh databases get the column from `schema.sql`.
- Open report details request `GET /api/items/:id/matches?algo=v2` and show returned similarity scores/reasons. Insights displays `last_refreshed_at` and any returned `by_month`/`by_year` aggregates, alongside category, location, weekday, and total metrics.
- Mobile controls use larger tap targets, Leaflet disables wheel/touch zoom on mobile to preserve page scrolling, and a ResizeObserver plus `invalidateSize()` handles map size changes.
- Verification on 2026-12-09: root `npm run lint` and `npm run build` passed; after the contact visibility update, `backend/npm test` passed all 27 tests. The backend tests emitted Gemini rate-limit fallback logs because the backend environment loaded its configured key.
- The Google frontend and backend client IDs were checked locally for presence and equality; their values are not recorded here.

## 15. Current implementation update (2026-12-10)

This section supersedes older feature, data-contract, permission, analytics, and fallback descriptions above where they conflict. `README.md` is the setup guide; `PROJECT_UPDATES.md` is the chronological change log.

- Report ownership: authenticated item routes support `PATCH /items/:id` and `DELETE /items/:id`. The backend checks ownership (or ADMIN role); the UI only shows controls to owners/admins. Edits cover title, description, category, location name, area type, and contact settings. Photo and map coordinates are not editable from the dialog.
- Deletion is soft: `deleted_at` is set, and deleted items are omitted from feed reads. ETL removes their warehouse fact rows on the next run. Existing databases need `backend/sql/migration_report_edit_delete.sql`.
- The report contract includes `area_type` with ACADEMIC, DINING, RECREATION, OUTDOOR, and OTHER. Existing databases need `backend/sql/migration_area_type.sql`; new databases receive it from `schema.sql`.
- Insights groups reports by broad area type rather than exact location. Area groups with fewer than three reports are combined into “Other / hidden groups.” It displays a resolved rate, which indicates report status and does not prove recovery. Run backend `npm run etl` to refresh warehouse metrics after reports change.
- Frontend category display names are centralized in `src/data/categories.js`; Clothing / Accessory is an available category while existing stored category values remain readable.
- The report form is divided into sections and its map supports a full-screen overlay. Navbar utility links/profile and auth/policy dialogs received layout refinements.
- Browser mock/localStorage fallback is enabled only in Vite development when the API is unreachable. Production surfaces connection failures instead of silently acting on local demo data. Sample-account shortcuts were removed; SQL seed data remains synthetic and for local/demo use only.
- Existing database setup may require the one-time `migration_contact_public.sql`, `migration_area_type.sql`, and `migration_report_edit_delete.sql` migrations. Apply only migrations whose columns are absent; afterward run ETL for current Insights.
- Verification reported for this update: frontend lint and production build passed; backend tests passed 27/27. Gemini fallback/rate-limit log output was observed during backend tests. Re-run checks before merging/pushing if files change after this review.

## 16. Cross-tab report freshness (2026-12-11)

- The Lost & Found feed fetches current reports on initial mount, when the tab regains focus, and every 15 seconds while visible. This lets a second browser/account see edits and soft deletions without manually refreshing the page; a server push/WebSocket is not used.
- If a periodic refresh fails, the current feed remains on screen and the user sees a notice that the app will retry automatically.

