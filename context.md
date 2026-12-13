# FoundIt Project Context

Reviewed: 2026-12-13

This document describes the implementation present in this repository at review time. Dependencies and generated build output are excluded. Never put credentials or secrets here.

## 1. Project overview

FoundIt is a community Lost & Found application. This repository contains a React/Vite frontend at the root and a Node/Express API backed by MySQL in backend/. People can browse and filter lost/found reports, search open items, create reports, view locations and possible matches, sign in, mark reports resolved, and view warehouse-based Insights.

## 2. Technology stack

- Frontend: React 19, Vite 8, JavaScript ES modules, Tailwind CSS 4, Lucide React, Leaflet 1.9, OpenStreetMap tiles.
- Backend: Node.js CommonJS, Express 5, mysql2/promise, dotenv, cors, bcrypt, @google/genai, Cloudinary (for photo storage).
- Database: MySQL operational tables and a small star-schema warehouse in foundit_db.
- Tests: Node built-in test runner and assert.
- External services: Gemini for semantic Finder search; OpenStreetMap tiles and Nominatim geocoding; Cloudinary for image hosting.
- Root scripts: dev, build, lint, preview. Backend scripts: start, dev, etl, test.

## 3. Project structure

- README.md: main setup, integration notes, API contract, limitations.
- CLAUDE.md: current engineering guide for this full-stack checkout.
- package.json, package-lock.json: frontend dependencies and scripts.
- vite.config.js, eslint.config.js, index.html: Vite, lint, and browser entry.
- src/main.jsx, src/App.jsx, src/index.css: React entry, application state/layout, global styles.
- src/services/api.js: API client, session handling, localStorage fallback, Finder fallback, geocoding.
- src/data/: categories, mock users, and report examples.
- src/hooks/: useLeafletMap, useReportDraft (localStorage draft persistence).
- src/utils/: relative time formatting, coordinate helpers.
- src/components/: Navbar, FilterBar, ItemFeed/Card, ItemMap, Modal, Report/Edit/Detail/Auth modals, OnboardingModal, Finder, Insights, ErrorBoundary.
- backend/src/server.js: Express app entry.
- backend/src/routes/: auth, item, match, ai, analytics.
- backend/src/services/: auth, item, matching, Finder, ETL, analytics, Cloudinary.
- backend/sql/: operational/warehouse schema and seed data.

## 4. System architecture

The browser loads items from GET /api/items into App state. The API client attaches a JWT Authorization Bearer value. Report creation, editing, login, and Finder call their corresponding routes. Express routes call service modules using parameterized mysql2 queries.

Authentication sessions are stored in `sessionStorage`, so they survive a page refresh but are cleared when the tab closes. Each tab signs in independently. Report drafts and other app data use separate storage keys.

Leaflet places markers where coordinates exist. Coordinates are normalized and validated to WGS84 bounds before submission. Users can pin manually, use geolocation, or search via Nominatim.

The ETL copies operational reports into dw\_ tables. Insights reads these warehouse tables. The backend debounces an ETL refresh after report create, edit, resolve, or soft-delete operations. The admin "Refresh Data" action triggers the same coordinated refresh manually. The Insights page re-fetches when opened, when its tab becomes active, and every 30 seconds while visible. `npm run etl` remains available for initial warehouse population or manual recovery. ETL currently scans all active reports, so consider incremental ETL if report volume grows substantially.

## 5. Finalized UX and Features

- **Onboarding:** A 4-step interactive walkthrough (`OnboardingModal`) for new visitors, replayable from the Navbar.
- **Policies and safety:** The Terms & Privacy modal has separate Terms, Privacy, and Safety Rules tabs with accurate data/third-party disclosures and anti-scam guidance.
- **General audience:** Product copy and demo listings use community/public-place wording. The database/API still uses the legacy `ACADEMIC` area enum value for compatibility; the forms and Insights label it as public buildings and services.
- **Advanced Filtering:** "My Reports" tab for personal report management and "Essentials Only" chip for high-priority items.
- **Map Upgrades:** Status-colored SVG markers, map legend, "Reset View" snapping, and Nominatim "Search place" in the map picker.
- **Report Management:** Draft reports are autosaved in `localStorage` without persisting contact information; owners/admins can replace or remove an attached photo while editing. Map pin coordinates remain unchanged when editing.
- **Media:** Full-screen photo lightboxes for close inspection of item details.
- **Keyboard Shortcuts:** `/` to focus search and `Escape` to close overlays.
- **Stability:** Global `ErrorBoundary` integration for resilient UI rendering.

## 6. Database structure

Operational tables in backend/sql/schema.sql:

- **users:** id, full_name, email, password_hash, role, policy_accepted_at, created_at.
- **items:** the API contract including coordinates, `area_type`, `contact_public`, `image_url`, `image_public_id`, and `deleted_at` for soft deletion.

Warehouse tables (prefixed `dw_`) track dates, categories, locations, and fact rows for resolved items and recovery rates.

## 7. API documentation highlights

- **PATCH /api/items/:id:** Supports multipart/form-data for updating text and replacing/removing photos.
- **POST /api/analytics/refresh:** Requires an authenticated ADMIN and triggers the warehouse ETL process.
- **GET /api/items:** Privacy-aware endpoint that strips `contact_info` unless the caller is the owner/admin or the report is marked public.

## 8. Development and Environment

Frontend reads `VITE_API_BASE_URL` (falls back to local port 5000). Backend requires `GEMINI_API_KEY` for semantic search and Cloudinary credentials for image storage. See `backend/.env.example`.

## 9. Recent Cleanup and Bug Fixes

- Fixed ReferenceErrors in Nominatim search integration.
- Normalized global coordinates to prevent Leaflet wrapping errors.
- Resolved race conditions in the Insights warehouse refresh action.
- Ensured consistent styling across mobile and desktop views using Tailwind CSS 4.
- Fixed multipart checkbox parsing so unchecked public-contact consent stays private during report edits.
- Made the edit upload optional, restored field validation, and verified item ownership before sending images to Cloudinary. Replaced/removed Cloudinary images are cleaned up after a successful database update.
- Fixed nested buttons in report cards and the default map view for Davao City.
- The Insights refresh action is now administrator-only and sends the stored auth token.
