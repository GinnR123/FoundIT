# FoundIt — Project Planning & Context Update

**Updated:** 2026-12-03  
**Active Branch of Truth:** `main` (replaces `dev`)  
**Rule:** Never put secrets, API keys, or real user credentials in this file.

---

## 1. Current Baseline & Ground Truth
- **Stack:**
  - **Frontend (Root `src/`):** React 19, Vite 8, Tailwind CSS 4, Lucide React, Leaflet 1.9, OpenStreetMap.
  - **Backend (`backend/`):** Node.js (CommonJS), Express 5, `mysql2/promise`, `bcrypt`, `@google/genai`, MySQL operational tables + `dw_` star-schema data warehouse.
- **Active Design System:** Follow `src/index.css` — dark charcoal/black interface, warm beige accents, muted gray text, thin borders, amber `LOST` / green `FOUND` badges, and Work Sans typography. Ignore conflicting ivory/red theme notes in `CLAUDE.md`.
- **API Origin:** Currently hardcoded to `http://localhost:5000/api` in `src/services/api.js` and `src/components/Insights.jsx`. Keep this and existing offline fallback behavior intact unless explicitly asked to change it.
- **Protected AI Finder Contract:** Do NOT break `POST /api/ai/search` (`{ query, dateRange }` → `{ item_ids: number[], summary: string }`) or its open-row validation and `deterministicKeywordSearch` fallback in `backend/src/services/aiFinderService.js`.

---

## 2. Current Subject Implementation Plan (5 Features + Mobile Polish)

All items below are scoped for the **current subject build** on `main`, developed on feature branches and merged once verified:

### Feature 1 — Authentication, Privacy, Security & Google Sign-In
- **DB (`users`):** Make `password_hash` nullable; add `google_id VARCHAR(255) NULL UNIQUE`.
- **Auth:** Issue real signed JWTs (`{ token, user }`) on `POST /api/auth/login`, `POST /api/auth/register`, and `POST /api/auth/google` (`{ idToken, policyVersion }`).
- **Middleware (`backend/src/middleware/authMiddleware.js`):**
  - `requireAuth`: verifies Bearer JWT (`JWT_SECRET`), sets `req.user`, returns `401` if invalid.
  - `optionalAuth`: sets `req.user` if valid JWT is present, otherwise `req.user = null`.
- **Privacy & Permissions:**
  - `GET /api/items` uses `optionalAuth` and sets `contact_info: null` for unauthenticated requests.
  - `POST /api/items` uses `requireAuth` (binds `user_id` from `req.user.id`).
  - `PATCH /api/items/:id/resolve` uses `requireAuth` and returns `403` unless `req.user.id === item.user_id` or `req.user.role === 'ADMIN'`.

### Feature 2 — Terms & Conditions / Privacy Policy
- **DB (`users`):** Add `policy_version VARCHAR(20) NULL` and `policy_accepted_at DATETIME NULL`.
- **Enforcement:** Require `policyVersion` (e.g., `"v1.0"`) on `POST /api/auth/register` and first-time `POST /api/auth/google` (reject with `400` if missing).
- **Frontend:** Add a viewable Terms & Conditions / Privacy Policy modal and a required acceptance checkbox on sign-up.

### Feature 3 — Generalized Insights & ETL Refresh Tracking
- **DB (`dw_etl_runs`):** Track `(run_id, ran_at, extracted_count, rejected_count, loaded_count)` whenever `npm run etl` runs.
- **API (`GET /api/analytics/insights`):** Return strictly aggregated warehouse data (zero personal details or `contact_info`): preserve `totals`, `by_category`, `top_locations` (top 5), `by_day_of_week`, and add `last_refreshed_at`, `by_month`, and `by_year`.
- **Frontend (`src/components/Insights.jsx`):** Display `last_refreshed_at`, clear definitions for `OPEN`, `RESOLVED`, and recovery rate, plus generalized trend views.

### Feature 4 — Cloud Photo Uploads (Cloudinary)
- **Storage Rule:** Never store image binaries in MySQL or local disk. Use `multer.memoryStorage()` and stream directly to Cloudinary.
- **DB (`items`):** Expand the 14-field `snake_case` contract to **16 fields** by adding nullable `image_url VARCHAR(500)` and `image_public_id VARCHAR(255)`.
- **API (`POST /api/uploads/image`):** Protected by `requireAuth`; accepts `multipart/form-data` field `image`; validates MIME types (`image/jpeg`, `image/png`, `image/webp`) and max size (`5 MB`); returns `201` with `{ image_url, image_public_id }`.
- **Frontend:** Add photo picker with client-side validation, preview, Replace/Remove controls in the Report modal, and render `image_url` on feed cards and the Detail modal.

### Feature 5 — Optional AI-Assisted Sensitive Photo Warning (Modular Plug-In)
- **Decoupled Rule:** Built only after Feature 4 passes tests; must never block uploads if Gemini is unavailable.
- **API (`POST /api/ai/scan-image`):** Protected by `requireAuth`; uses `@google/genai` (`aiVisionService.js`) with timeout and safe fallback to flag IDs, addresses, or sensitive documents.
- **Response Contract:**
  ```json
  {
    "flagged": false,
    "reasons": [],
    "scan_unavailable": false,
    "disclaimer": "Automated scanning can miss sensitive information and does not guarantee privacy. Please review your photo before submitting."
  }
  ```

### Frontend Polish (Zero Backend Dependency)
- **Mobile Usability (`360px–768px`):** Audit spacing, text readability, `>= 44px` tap targets, modal scrolling, and Leaflet map usability (`map.invalidateSize()` on expand/toggle without trapping page scroll).
- **Detail Modal `v2` Matches:** Wire existing `GET /api/items/:id/matches?algo=v2` into the Report Detail modal for `OPEN` items.

---

## 3. Async Team Ownership & File Boundaries

Team members work on **different schedules**. Keep branches isolated to avoid merge conflicts:

| Member | Branch | File Ownership | Key Responsibilities |
| :--- | :--- | :--- | :--- |
| **Member 1 (Frontend & Integration Lead)** | `polish/mobile-and-matches` (Wave 1), then feature integration branches | Root `src/`, `index.html`, root `package.json`, `README.md`, `CLAUDE.md` | Mobile polish, Detail modal `v2` matches, Terms/Auth/Insights/Photo UI, merging branches into `main`, final E2E smoke test. |
| **Member 2 (Backend, DB & DW Lead)** | `feat/auth-terms-insights` | `backend/sql/`, `authMiddleware.js`, `authRoutes/Service`, `itemRoutes/Service`, `analyticsService`, ETL, `backend/tests/backend.test.js` | Features 1, 2, 3 + `items` photo columns (`image_url`, `image_public_id`). |
| **Member 3 (Cloudinary & AI Lead)** | `feat/cloudinary-and-ai-scan` | `cloudinaryService.js`, `uploadRoutes.js`, `aiVisionService.js`, `aiRoutes.js`, `backend/tests/uploadAndAi.test.js` | Feature 4 (Cloudinary) + Optional Feature 5 (AI Vision). Uses a local `requireAuth` pass-through placeholder if Member 2 is not merged yet. |

---

## 4. Merge & Verification Checklist

Before merging any branch into `main`:
1. If Member 3 merged before Member 2, replace the temporary `requireAuth` placeholder in `uploadRoutes.js` and `aiRoutes.js` with `const { requireAuth } = require('../middleware/authMiddleware');`.
2. Run verification commands:
   - Root: `npm run lint` and `npm run build`
   - Backend: `cd backend && npm test` (must pass both `backend.test.js` and `uploadAndAi.test.js`)
3. Confirm `.env` files remain ignored by Git and only placeholder variable names are added to `backend/.env.example`.