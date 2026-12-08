# Tendy & Trendy Tickets — Update and Validation Report

## Changes made

- Applied the official Tendy & Trendy Tickets name to customer-facing Events copy, event FAQs, notification/email wording, login copy, footer, ticket labels and downloadable pass text.
- Used the supplied `tendy-trendy-tickets-banner.png` in the shared app logo, Events desktop/mobile header, Events footer and generated nightlife PDF pass.
- Added a separate square navy-and-gold `favicon-ttt.png` and replaced the old purple favicon.
- Removed unused legacy Zinewood/Bookmyscreen logo image files from the public image directory. Existing theatre background artwork was retained because it is not a logo.
- Reworked the shared Tailwind brand palette to midnight navy, champagne gold, ivory and dark-blue surfaces. Recoloured the Events scoped styles and movie ticket accents.
- Made the Events service port environment-configurable with a safe local default of `8081`; corrected `events-backend/.env.example` from `8080` to `8081`.
- Made Vite proxy targets configurable through `frontend/.env.local` values documented in `frontend/.env.example`. The default Events path remains same-origin `/events-api`, rewritten to `/api/...` on the Events service at port `8081`.
- Tightened Events CORS to use the configured allowed-origin list rather than a wildcard.
- Updated Windows and macOS/Linux startup scripts to start all three backend services and wait for the Events API port before starting the frontend.
- Changed the Events data initializer so it repairs missing/outdated coordinates without deleting and reseeding existing event rows. This protects event records that may be referenced by existing bookings.
- Preserved internal storage keys, legacy API paths, environment/property identifiers, database schema and the existing main H2 database file.

## Events API wiring

- Frontend calls: `/events-api/api/events` and `/events-api/api/events/featured`.
- Vite proxy: `/events-api` → `http://localhost:8081`, stripping only the `/events-api` prefix.
- Events backend controller base path: `/api/events`.
- Events backend default port: `8081` (override with `PORT`).

The uploaded source contains controller mappings for:
- `GET /api/events`
- `GET /api/events/featured`
- `GET /api/events/{slug}`
- `GET /api/events/{id}/related`

The two requested GET routes are present in source. A live HTTP response could not be verified in this environment because the Maven wrapper could not download Maven from Maven Central.

## Validation performed

**Passed**
- Parsed `events-data.json` and the included Postman collection as valid JSON.
- Confirmed the Events controller contains the `/api/events` base mapping and `/featured` mapping.
- Confirmed the Events backend default port is `8081`.
- Confirmed the Vite `/events-api` proxy and Events frontend default API base path agree.
- Confirmed the supplied banner and generated 512×512 favicon exist.
- Confirmed the existing `backend/data/movieeventdb.mv.db` file remains present and was not modified.
- Ran `node --check` successfully on 28 frontend `.js` files.

**Not verified in this environment**
- `npm ci` did not complete because package installation could not reach the package registry. Therefore a full TypeScript check and Vite production build were not run.
- The Maven wrapper could not download Maven from Maven Central. Therefore Java compilation, Spring Boot startup, database startup and live API requests were not run.
- Browser-based booking, payment, authentication, Movie booking, mobile layout, email delivery and PDF rendering were not end-to-end tested.

## Run locally (Windows)

1. Install Java 17+ and Node.js 18+.
2. Open the extracted project folder.
3. Run `start.bat`.
4. The script starts the main API (`8080`), Events API (`8081`), Sports API (`8083`) and frontend (`5173`).
5. Open `http://localhost:5173`.

For separate terminals:
- `cd backend` → `mvnw.cmd spring-boot:run`
- `cd events-backend` → `mvnw.cmd spring-boot:run`
- `cd sports-backend` → `mvnw.cmd spring-boot:run`
- `cd frontend` → `npm install` then `npm run dev`

Optional: copy `frontend/.env.example` to `frontend/.env.local` and change the service URLs only if your local ports differ. Do not put production payment or mail credentials in source control.
