# FoundIt — AI Chat Migration Memory

**Prepared:** 2026-12-13 (Asia/Manila)  
**Workspace:** `C:\Users\GINN RUSSEL\Downloads\FoundIT`  
**Repository:** `https://github.com/GinnR123/FoundIT.git`  
**Branch:** `main`  
**Latest observed commit before this memory file:** `d220b44 favicon changed` (`origin/main` pointed to the same commit in this workspace)

This is a practical handoff for a new AI chat. It summarizes the project and the latest work; it is not a full transcript.

## Current state and immediate follow-up

- FoundIt is deployed at [https://foundit-dwwb.netlify.app/](https://foundit-dwwb.netlify.app/). The frontend is on Netlify; the Express API and MySQL database are on Railway.
- Railway's production environment contains the MySQL service and a GitHub-connected service named `FoundIT`. In the Railway service console, `/app` contained the backend files (`package.json`, `src/`, `sql/`, `node_modules/`).
- The production database is named `foundit_db`.
- Insights was empty because it reads the data warehouse, not directly from `items`. A Railway query showed 20 active reports, 0 rows in `dw_fact_item_reports`, and no `dw_etl_runs` timestamp. The ETL was manually run successfully and loaded all 20 reports; the user then confirmed Insights displayed data.
- Automatic Insights refresh was implemented in commit `931dc9b`. The user later reported a new test did not refresh after waiting two minutes, and Railway's Deployments screen did not show that latest commit. They were instructed to select the **FoundIT** service and run **Ctrl+K → Deploy Latest Commit**, then confirm the successful deployment's commit. It is not confirmed that this deployment has completed. This is the main unresolved issue.
- A later commit `d220b44` changed the favicon. The current tree has `index.html` pointing to `public/favicon.png`; the old `public/favicon.svg` was removed. Confirm Netlify has deployed the favicon commit if the browser still shows the old icon.
- Latest local/remote-tracking state was clean and `HEAD` matched `origin/main` at `d220b44` before creating this memory file. The assistant's own `git push` initially failed due to missing GitHub credentials; subsequent local refs showed the user likely pushed successfully. A direct network verification was unavailable from the assistant environment.
- The memory file and its update-log entry are new local changes and need to be committed/pushed if they should travel with the project.

### How to diagnose an automatic Insights refresh

1. Ensure Railway's successful **FoundIT backend** deployment includes `931dc9b` or a later commit, and Netlify has deployed the frontend polling change from the same commit.
2. After that deploy, create/edit/resolve/delete a report. A change made before the new backend deployment does not trigger the new hook retroactively.
3. In Railway MySQL, compare the latest ETL timestamp before/after the report change:

   ```sql
   SELECT MAX(ran_at) AS last_refresh FROM foundit_db.dw_etl_runs;
   ```

   The backend should run ETL about 0.5 seconds after the successful report mutation. The Insights UI re-fetches on entry/focus and every 30 seconds while visible.
4. If the time does not advance, check Railway **FoundIT → Deployments** commit and service logs for `[ETL] Automatic warehouse refresh failed` / `Starting ETL process` / `[ETL Complete]`.
5. If ETL time advances but the UI stays stale, check that Netlify deployed the updated `src/components/Insights.jsx`, then focus the Insights tab or wait up to 30 seconds.

Railway's Console PATH did not include `node` or `npm`, even though Node existed. At `/app`, this worked for manual ETL:

```sh
/mise/installs/node/26.13.1/bin/node src/services/etlService.js
```

It printed `Extracted: 20, Rejected: 0, Loaded: 20`. Do not use the MySQL service Console to run Node commands.

## Project overview

FoundIt is a community lost-and-found application. The root directory is a React 19/Vite 8 frontend; `backend/` is a Node.js CommonJS/Express 5 API using MySQL. Users can browse/filter/search reports, create reports, view map locations and suggested matches, use Finder, and view aggregate Insights. Image files are stored in Cloudinary; MySQL stores image URLs and public IDs, not image binaries.

### Key directories and files

- `src/App.jsx` — Main frontend state, page/tab selection, report loading, and app layout.
- `src/services/api.js` — API requests, auth token/session handling, report operations, Finder, geocoding, and development-only fallback behavior. Production should use `VITE_API_BASE_URL` and not silently store mock reports.
- `src/components/` — UI: `ReportModal.jsx`, `EditReportModal.jsx`, `ItemDetailModal.jsx`, `ItemFeed.jsx`, `ItemCard.jsx`, `ItemMap.jsx`, `AuthModal.jsx`, `Finder.jsx`, `Insights.jsx`, `Navbar.jsx`, policy/help/onboarding modals.
- `src/hooks/` — `useLeafletMap.js`, `useReportDraft.js`.
- `src/index.css` — Dark charcoal/warm beige design system and shared styling.
- `index.html` — Page title and favicon link.
- `public/favicon.png` — Current user-supplied favicon.
- `backend/src/server.js` — Express app and API route mounting/CORS.
- `backend/src/config/db.js` — MySQL connection pool; reads `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.
- `backend/src/routes/` — `authRoutes.js`, `itemRoutes.js`, `matchRoutes.js`, `aiRoutes.js`, `uploadRoutes.js`, `analyticsRoutes.js`.
- `backend/src/services/` — Auth, item/report logic, matching, AI, Cloudinary, analytics, ETL, and `warehouseRefreshService.js`.
- `backend/sql/schema.sql` — Creates `foundit_db`, operational tables, and data-warehouse tables.
- `backend/sql/migration_contact_public.sql`, `migration_area_type.sql`, `migration_report_edit_delete.sql` — Existing database migrations; fresh schema includes these fields.
- `backend/sql/seed.sql` — 32 synthetic reports plus demo users, including a known demo admin password. Do not use these demo accounts on a public deployment.
- `backend/sql/seed_demo_safe.sql` — 18 synthetic `[DEMO]` reports, no login accounts, generic areas, no map coordinates, and private placeholder contact. Import only once and only if fictional reports should be visible.
- `tests/performance/` and `docs/performance-analysis.md` — k6 plans, result files, charts, and performance analysis.
- `backend/tests/` — Backend unit/integration and search evaluation artifacts.
- `README.md`, `backend/README.md`, `context.md`, `contextUpdate.md`, `PROJECT_UPDATES.md` — Project documentation. `context.md` and `PROJECT_UPDATES.md` are the most recently maintained. `contextUpdate.md` is old (2026-12-03) and contains stale/conflicting implementation notes; prefer current source and `context.md`.

## Data, privacy, and permissions

- The `items` table is the operational source of truth. Insights reads aggregates from `dw_fact_item_reports` and the `dw_dim_*` warehouse tables; the ETL records runs in `dw_etl_runs`.
- `DB_NAME` defaults to `foundit_db`. Local phpMyAdmin/MySQL is separate from Railway's production database.
- A normal user can report items and manage their own reports (edit, soft-delete, resolve). Admin can manage any report, view private contact details on all reports, and manually refresh Insights. There is no in-app user-management screen.
- Contact is private unless the report owner explicitly makes it public. Do not include credentials or personal/sensitive data in reports or photos.
- Auth sessions use `sessionStorage`: a refresh keeps a session, closing that tab clears it; separate tabs can sign into separate accounts. Report drafts are separate and avoid storing contact information.
- Google sign-in uses matching backend `GOOGLE_CLIENT_ID` and frontend `VITE_GOOGLE_CLIENT_ID`; configure the deployed origin in Google Cloud OAuth settings.
- Required/optional server variables are listed in `backend/.env.example`; frontend build variables are in root `.env.example`. Never read, paste, commit, or document real `.env` values. Root `.gitignore` ignores `.env` and `backend/.env` while allowing `.env.example`.

## Automatic Insights behavior (commit `931dc9b`)

- `backend/src/services/warehouseRefreshService.js` debounces ETL by 500 ms, coalesces closely spaced report mutations, and requests another pass if changes arrive during an active refresh.
- `backend/src/routes/itemRoutes.js` schedules it after successful report create, edit, resolve, and soft-delete operations.
- `backend/src/routes/analyticsRoutes.js` keeps the authenticated ADMIN-only manual refresh endpoint and routes it through the same refresh coordinator.
- `src/components/Insights.jsx` reloads on page entry, tab focus/visibility, and every 30 seconds while visible.
- This ETL currently scans the full set of active reports. Fine for the pilot's small dataset; consider incremental ETL if report volume grows substantially.
- Manual initial/recovery command from `backend/`: `npm run etl`.

## Recent chat decisions and work

- User asked for owner-selectable public contact information. Keep the opt-in default private.
- User asked whether they could deploy early and apply teacher feedback later; the app can be updated through normal commits and platform redeploys.
- User requested beginner-friendly database/deployment help and concise, step-by-step explanations.
- UI changes over prior chats included navbar alignment, simplified Terms & Privacy dialog, Insights generalized area types/privacy threshold, sign-in/register layout, report form sections, full-screen map option, removal of sample-account login shortcuts, and owner report edit/delete.
- User asked whether to include k6 tests; performance artifacts are under `tests/performance/` and `docs/`.
- Most recent asks: make Insights refresh automatic, deploy latest Railway commit, and replace favicon with supplied image.
- Current policy modal follow-up: adapted the teammate's draft instead of copying it verbatim. The new tabs disclose actual behavior (soft-delete retention, Cloudinary image retention, visible map pins, no self-service account deletion, no real-world identity/ownership verification) and add safety advice. Do not reintroduce the teammate's unverified email address or advice to share device unlock codes.
- Audience wording: FoundIt is a general community Lost & Found app, not a school/campus app. User-facing area labels and mock/demo records use public/community locations. The database/API's `ACADEMIC` area value remains as a legacy key for compatibility; it is displayed as “Public building or service” / “Public buildings and services.”

## Commands and deployment notes

Run in the repository root:

```powershell
npm run dev
npm run lint
npm run build
```

Run from `backend/`:

```powershell
npm run dev
npm start
npm run etl
npm test
```

Backend production variables belong in Railway service secrets; frontend `VITE_*` variables belong in Netlify build settings. Netlify hosts only the frontend; Railway hosts the API and MySQL. If Railway's commit is stale, open the **FoundIT** service and use **Ctrl+K → Deploy Latest Commit**, then verify the deployment shows the intended SHA. Ensure the Railway service uses the backend directory and production branch `main`. Netlify also must finish a successful build for frontend changes such as favicon/polling.

**Documentation gap:** `README.md` refers to `DEPLOYMENT_GUIDE.txt`, and the older update log says it was added, but the file was absent from the current checkout during this handoff. Recreate or fix that link if maintaining the beginner deployment tutorial.

## Verification and working tree at handoff

- Automatic Insights and favicon changes had `git diff --check` pass during their work. No tests were run for the automatic-refresh change.
- At the start of generating this handoff, `main` and the local `origin/main` ref matched at `d220b44`. This memory file is new and will be uncommitted until it is added to Git; update `PROJECT_UPDATES.md` accordingly.
- Do not claim Railway/Netlify live deployments are current until their dashboards show successful deployments for the latest commit.
