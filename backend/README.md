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
4. **Import Database & Seed Data**:
   ```bash
   mysql -u root -p < sql/schema.sql
   mysql -u root -p < sql/seed.sql
   ```
5. **Run Data Warehouse ETL**:
   ```bash
   npm run etl
   ```
6. **Start the Server**:
   ```bash
   npm run dev      # Development (with watch mode)
   npm start        # Production
   ```
7. **Run Unit Tests**:
   ```bash
   npm test
   ```

---

## API Endpoints

### Auth
- **POST /api/auth/register** — Register a new user (`{ full_name, email, password }`)
- **POST /api/auth/login** — Authenticate user (`{ email, password }`)

### Items
- **GET /api/items** — Retrieve all items (14 fields, ordered by newest)
- **POST /api/items** — Report a lost or found item
- **PATCH /api/items/:id/resolve** — Mark an item as RESOLVED
- **GET /api/items/:id/matches?algo=v2** — Find potential matches using v1 or v2 scoring algorithm

### AI Search
- **POST /api/ai/search** — Search open items by keyword query and date range (`{ query, dateRange }`)

### Analytics & Insights
- **GET /api/analytics/insights** — Retrieve data warehouse KPI totals, category breakdowns, top locations, and reporting frequency by day of week.
