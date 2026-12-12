# FoundIt

FoundIt is a community Lost & Found app. This repository contains a React 19 + Vite frontend at the root and an Express + MySQL API in `backend/`. Reports, authentication, photo metadata, and generalized Insights are handled by the backend; uploaded photo files are stored in Cloudinary.

## Requirements

- Node.js and npm
- MySQL (XAMPP is supported)
- A Google OAuth web client ID for Google sign-in (optional)
- Cloudinary credentials for report photo uploads (optional)
- A Gemini API key for AI Finder/photo scanning (optional; services fall back gracefully)

## Local setup

Install dependencies from both project folders:

```powershell
npm install
cd backend
npm install
```

### Configure the API

From `backend/`, copy `.env.example` to `.env`, then set the values for your local MySQL instance:

```powershell
Copy-Item .env.example .env
notepad .env
```

At minimum, configure `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, and `CLIENT_URL`. Use the actual MySQL port shown by your setup (the XAMPP setup documented for this project commonly uses `3307`; the example defaults to `3306`). `DB_NAME` defaults to `foundit_db`.

For Google sign-in, set backend `GOOGLE_CLIENT_ID`. For image uploads, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. For AI search and photo scanning, set `GEMINI_API_KEY`. The backend example lists these optional integration variables; fill them in only when enabling the corresponding feature. Never commit `.env` files or put backend secrets in frontend variables.

### Configure the frontend

In the repository root, create `.env` (or another Vite-supported local env file) with:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_web_client_id
```

The frontend Google client ID must match the backend client ID. The Vite variable is public in the browser; configure authorized JavaScript origins in Google Cloud Console, such as `http://localhost:5173`. Restart Vite after changing frontend environment values.

### Create the database

Start MySQL, then import the schema and, optionally, the synthetic seed data. In XAMPP Shell or Command Prompt, from the `backend/` folder, for example:

```bat
mysql -h 127.0.0.1 -P 3307 -u root -p < sql\schema.sql
mysql -h 127.0.0.1 -P 3307 -u root -p < sql\seed.sql
```

Use your configured MySQL port and account. Omit `-p` only when the account has no password. `schema.sql` creates `foundit_db` and the tables, including the `contact_public` report setting. Seed data is synthetic; do not import it repeatedly into an existing database unless you intend to add/reset demo records.

For an existing database, apply each migration that has not already been applied. These commands are one-time operations; skip a migration if its column already exists:

```bat
mysql -h 127.0.0.1 -P 3307 -u root -p < sql\migration_contact_public.sql
mysql -h 127.0.0.1 -P 3307 -u root -p < sql\migration_area_type.sql
mysql -h 127.0.0.1 -P 3307 -u root -p < sql\migration_report_edit_delete.sql
```

`migration_contact_public.sql` adds the owner-controlled public contact setting. `migration_area_type.sql` adds the broad area classification used by report forms and generalized Insights. `migration_report_edit_delete.sql` adds `deleted_at` for soft deletion. Fresh databases get these columns from `schema.sql`. A soft-deleted report stays in the operational database but is excluded from feed results and from warehouse totals after ETL refresh.

The contact setting defaults to private for existing reports. Seed accounts and reports are synthetic local/demo data; do not use the published demo passwords on a public deployment. Then populate or refresh the Insights warehouse:

```powershell
npm run etl
```

### Start the app

Use two terminals.

**Backend** (from `backend/`):

```powershell
npm run dev
```

The API listens on `http://localhost:5000` by default.

**Frontend** (from the repository root):

```powershell
npm run dev
```

Open `http://localhost:5173`.

## Main features

- Lost and Found feed with search, filters, report details, and map
- JWT-based email/password login and optional Google sign-in
- Sign-in is stored per tab and clears when that tab closes; refreshing the tab keeps the session
- Terms & Privacy views and required policy acceptance during registration
- Owner/admin resolve permissions and owner-controlled public contact visibility
- Owner/admin report editing and soft deletion (deleted rows remain in MySQL)
- Owners/admins can edit report text, category, location, broad area type, contact visibility, and replace or remove a photo; report map coordinates cannot currently be edited
- Optional report photos with Cloudinary upload and AI sensitive-content warnings
- `v2` match suggestions for open reports
- Finder search with deterministic keyword fallback
- Generalized Insights from warehouse aggregates, including refresh time and optional month/year views
- Administrators can manually refresh the Insights warehouse; visitors can view the aggregated results but cannot trigger ETL
- Broad area-type analytics; exact report locations remain available for map display but are not shown in the Insights breakdown
- Insights groups broad area types and combines groups with fewer than three reports into a privacy-preserving “Other / hidden groups” row; refresh the warehouse after report changes
- Report categories use consistent user-facing labels, including Clothing & accessories; legacy stored category values remain supported
- The report form groups fields by purpose and includes an expanded full-screen map option for pin placement

Contact visibility is private by default. When an owner selects **Show this contact information publicly**, anyone who can view that report can see its contact details. Otherwise, only the report owner and administrators can see them. If a finder cannot see contact details, they can submit a FOUND report so the owner can follow up if the reports match.

Photo upload requires Cloudinary configuration. If the AI photo scan is unavailable, the app shows a notice and allows the report to proceed. Automated scanning can miss sensitive information; review photos before posting.

Clicking **Find on map** sends the entered location text to OpenStreetMap Nominatim. The app does not send location text while the user types.

## Environment variables and deployment

For beginner-friendly deployment instructions for this repository, see [DEPLOYMENT_GUIDE.txt](DEPLOYMENT_GUIDE.txt).

The root `.env.example` documents frontend variables. `VITE_API_BASE_URL` must include `/api`, for example `https://your-api.example.com/api`; the frontend uses the value directly. `VITE_GOOGLE_CLIENT_ID` is a public identifier, not a secret.

For a production frontend, set these Vite variables in the build environment and rebuild. For a production API, set database, JWT, Google, Cloudinary, and Gemini values in the hosting provider’s server-side secret settings. Configure the API CORS `CLIENT_URL` for the deployed frontend origin. Do not upload local `.env` files or use a MySQL root account for a public deployment; use a database user scoped to the application database.

The local MySQL database and a hosted database are separate unless the API is explicitly configured to connect to the local one. Local phpMyAdmin changes do not update a deployed database.

## API overview

All routes are under `/api`:

- `POST /auth/register` — `{ full_name, email, password, policyVersion }`; returns `{ token, user }`.
- `POST /auth/login` — `{ email, password }`; returns `{ token, user }`.
- `POST /auth/google` — `{ idToken, policyVersion? }`; first-time users must accept the policy.
- `GET /items` — reports, with contact details returned only to authorized viewers or when the owner opted into public visibility.
- `POST /items` — authenticated report creation; accepts `area_type`, `contact_public`, optional coordinates, and image metadata.
- `PATCH /items/:id` — owner/admin report edits.
- `DELETE /items/:id` — owner/admin soft delete.
- `PATCH /items/:id/resolve` — owner/admin only.
- `GET /items/:id/matches?algo=v2` — suggested open opposite-type reports with scores and reasons.
- `POST /uploads/image` — authenticated multipart upload with field `image`; returns Cloudinary `image_url` and `image_public_id`.
- `POST /ai/scan-image` — authenticated multipart image scan with field `image`.
- `POST /ai/search` — Finder search using `{ query, dateRange }`.
- `GET /analytics/insights` — generalized warehouse aggregates and `last_refreshed_at`.

The item response uses snake_case fields: `id`, `user_id`, `full_name`, `contact_info`, `contact_public`, `type`, `title`, `description`, `category`, `location_name`, `area_type`, `latitude`, `longitude`, `status`, `matched_item_id`, `image_url`, `image_public_id`, and `created_at`.

Local mock data is only used by the frontend development server when the API cannot be reached. Production deployments surface API connection errors instead of silently accepting mock logins or storing reports only in the browser.

## Checks

Run frontend checks from the repository root:

```powershell
npm run lint
npm run build
```

Run backend tests from `backend/`:

```powershell
npm test
```

The backend refreshes the Insights warehouse shortly after a report is created, edited, resolved, or deleted. For initial population or a manual recovery refresh, run `npm run etl` from `backend/`. The Insights page checks for new aggregates when opened, when the browser tab becomes active, and every 30 seconds while visible.

## Notes

- Development mode can show synthetic browser data if the API is unreachable. This fallback is disabled in production; use synthetic data for demos and review API errors.
- Contact visibility is an owner choice; public means visible to anyone viewing the report.
- AI photo checks are advisory and do not guarantee that a photo is free of sensitive information.
