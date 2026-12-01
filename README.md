# FoundIt

FoundIt is a community Lost & Found app. This repository contains a Vite + React frontend at the root and an Express + MySQL backend in `backend/`. The backend also includes seed data, an ETL job for the Insights data warehouse, and automated tests.

## Requirements

- Node.js and npm
- XAMPP with MySQL running (the setup below uses port `3307`)
- Git, if cloning the repository
- A Gemini API key is optional. Finder has a deterministic keyword fallback when no key is configured or Gemini is unavailable.

## First-time setup on Windows

Open PowerShell in the repository folder:

```powershell
cd "C:\Users\<your-name>\Desktop\foundit-frontend"
```

Install frontend and backend dependencies in their separate folders:

```powershell
npm install
cd backend
npm install
```

### Configure the backend

From `backend/`, copy the example environment file and edit `.env`:

```powershell
Copy-Item .env.example .env
notepad .env
```

For the local XAMPP setup described here, use these values:

```dotenv
PORT=5000
DB_HOST=localhost
DB_PORT=3307
DB_USER=root
DB_PASSWORD=
DB_NAME=foundit_db
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=
```

Leave `DB_PASSWORD` blank if your XAMPP root account has no password. Add a Gemini key only if you have one. Keep `backend/.env` private; Git ignores it. On another computer, set `DB_PORT` and `DB_PASSWORD` to match that computer's MySQL settings.

### Create and seed the local database

Start MySQL from the XAMPP Control Panel. Then open **XAMPP Shell**, move to this repository's `backend` folder, and import the schema followed by seed data:

```bat
cd /d "C:\Users\<your-name>\Desktop\foundit-frontend\backend"
mysql -h 127.0.0.1 -P 3307 -u root < sql\schema.sql
mysql -h 127.0.0.1 -P 3307 -u root < sql\seed.sql
```

These commands assume the root account has a blank password, so they intentionally omit `-p`. If MySQL prompts for a password or reports a connection error, check the XAMPP MySQL port and account settings. The schema creates and selects `foundit_db`. Do not import `seed.sql` repeatedly into an already populated database unless you intend to reset or update its data.

Refresh the warehouse tables after seeding, from `backend/`:

```powershell
npm run etl
```

The job prints extracted, rejected, and loaded row counts when it finishes.

## Run FoundIt locally

Use two terminals and leave both servers running.

**Terminal 1 — backend**, from the `backend/` folder:

```powershell
npm run dev
```

The API listens at `http://localhost:5000`.

**Terminal 2 — frontend**, from the repository root:

```powershell
cd ..
npm run dev
```

Open `http://localhost:5173` in your browser. The ignored root `.env.local` should contain:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

Create or update that file in the repository root if needed. Vite reads it when it starts, so restart the frontend after changing it. The frontend appends `/api` to this base URL.

## Use the deployed backend

To build the frontend against the hosted API, the root `.env.production` should contain:

```dotenv
VITE_API_BASE_URL=https://foundit-backend-production-85a29e9e.up.railway.app
```

There should be no trailing slash or `/api`; the app adds `/api` itself. Then, from the repository root:

```powershell
npm run build
npm run preview
```

`npm run dev` uses `.env.local`; `npm run build` uses `.env.production`. If the app shows “Could not load reports” or “Failed to load insights,” check the browser's Network tab and the backend logs. The Railway API has previously returned `Unknown database 'foundit'`; if that happens, the hosted backend's database configuration must be corrected by the backend/deployment owner. Changing the local XAMPP database will not fix a cloud database error.

## Useful commands

Run frontend checks from the repository root:

```powershell
npm run lint
npm run build
```

Run backend tests from `backend/`:

```powershell
npm test
```

The root lint command is configured to check frontend files and ignore `backend/`. The backend tests are designed to run without a live Gemini API key. Run `npm run etl` again whenever you need to refresh the warehouse data used by Insights.

## Main features

- Lost and Found reports with search, category filters, and report details
- Finder search over open reports, with a deterministic fallback when AI search is unavailable
- Leaflet map, manual map pinning, browser geolocation, and user-triggered OpenStreetMap Nominatim lookup
- Report submission, possible matches, sign-in, and resolution flow
- Insights backed by the `dw_` warehouse tables

Clicking **Find on map** sends the typed location to OpenStreetMap Nominatim. Search is user-triggered; the app does not send location text while the user types.

## API and data contract

The backend routes currently used by the frontend are:

- `POST /api/auth/register` and `POST /api/auth/login`
- `GET /api/items` and `POST /api/items`
- `PATCH /api/items/:id/resolve`
- `GET /api/items/:id/matches`
- `POST /api/ai/search`
- `GET /api/analytics/insights`

Item responses use the following 14 snake_case fields. Keep their names and types stable when changing the API or database mapping:

`id`, `user_id`, `full_name`, `contact_info`, `type`, `title`, `description`, `category`, `location_name`, `latitude`, `longitude`, `status`, `matched_item_id`, `created_at`.

## Known limitations

- Sign-in currently uses lightweight demo Bearer authentication; the backend does not verify a signed token or enforce owner/admin authorization for resolving reports. This is not production-grade authentication.
- `contact_info` is part of the required item response and is accessible through the public API. Do not use real sensitive contact information in demo data.
- The frontend may use localStorage sample data when the backend cannot be reached. HTTP error responses are shown to the user and do not trigger that fallback.
- Nominatim is a public geocoding service; clicking its lookup button sends the entered location text to that service.
