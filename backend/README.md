# FoundIt Backend

Community Lost & Found Platform backend built with Node.js, Express, and MySQL operational & data warehouse databases.

## Tech Stack
- **Runtime**: Node.js (CommonJS)
- **Framework**: Express
- **Database**: MySQL (`mysql2/promise`)
- **Security**: `bcrypt` for password hashing, parameterized queries (`?`) for SQL injection prevention.
- **Testing**: Node.js built-in test runner (`node --test`)

---

## Setup Instructions

1. **Prerequisites**: Ensure Node.js and MySQL are installed and running.
2. **Clone & Install**:
   ```bash
   git clone https://github.com/GinnR123/foundit-backend.git
   cd foundit-backend
   npm install
   ```
3. **Configure Environment**:
   Copy `.env.example` to `.env` and fill in your MySQL credentials:
   ```bash
   cp .env.example .env
   ```
4. **Create the database** (run from the repository's `backend/` directory; use your configured MySQL host/port):
   ```bash
   mysql -h 127.0.0.1 -P 3307 -u root -p < sql/schema.sql
   mysql -h 127.0.0.1 -P 3307 -u root -p < sql/seed.sql
   ```
   Seed content is synthetic demo data. Do not import it repeatedly into a database with existing reports, or use demo credentials for a public deployment.
5. **Existing database only**: apply any missing migrations once. Skip migrations whose columns already exist:
   ```bash
   mysql -h 127.0.0.1 -P 3307 -u root -p < sql/migration_contact_public.sql
   mysql -h 127.0.0.1 -P 3307 -u root -p < sql/migration_area_type.sql
   mysql -h 127.0.0.1 -P 3307 -u root -p < sql/migration_report_edit_delete.sql
   ```
6. **Populate the Insights warehouse** after setup:
   ```bash
   npm run etl
   ```
   After initial setup, the backend automatically refreshes Insights shortly after a report is created, edited, resolved, or deleted. The command remains available for manual refreshes and recovery.
7. **Start the Server**:
   ```bash
   npm run dev      # Development (with watch mode)
   npm start        # Production
   ```
8. **Run Unit Tests**:
   ```bash
   npm test
   ```

---

## API Endpoints

### Auth
- **POST /api/auth/register** — Register a new user (`{ full_name, email, password }`)
- **POST /api/auth/login** — Authenticate user (`{ email, password }`)

### Items
- **GET /api/items** — Retrieve undeleted items ordered by newest; contact visibility follows report privacy settings.
- **POST /api/items** — Report a lost or found item
- **PATCH /api/items/:id** — Owner/admin update of supported report fields.
- **DELETE /api/items/:id** — Owner/admin soft-delete; the row remains in MySQL with `deleted_at` set.
- **PATCH /api/items/:id/resolve** — Owner/admin mark an item as RESOLVED
- **GET /api/items/:id/matches?algo=v2** — Find potential matches using v1 or v2 scoring algorithm

### AI Search
- **POST /api/ai/search** — Search open items by keyword query and date range (`{ query, dateRange }`)

### Analytics & Insights
- **GET /api/analytics/insights** — Retrieve warehouse KPIs, category and generalized area type counts, and report frequency. Sparse area groups are combined for privacy.
- **POST /api/analytics/refresh** — Authenticated ADMIN only; refreshes warehouse data from current undeleted reports.
