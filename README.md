# ShownSpace

# Tendy & Trendy Tickets

One login, one landing page, three ticket modules, one notification bell.

| Part | Folder | Port | What it is |
|---|---|---|---|
| Combined API | `backend/` | 8080 | Movies, accounts, notifications, Events and Sports |
| Frontend | `frontend/` | 5173 | One React app. Proxies `/api`, `/events-api`, and `/sports-api` to the combined backend |

## Run

Needs Java 17+ and Node 18+. Windows: `start.bat`. Mac/Linux: `./start.sh`.
Or in two terminals: `cd backend && ./mvnw spring-boot:run`, then `cd frontend && npm install && npm run dev`.
Open http://localhost:5173/ and sign in with your existing account.

## Backend modules and databases

All three Java modules now run in one Spring Boot 4.2.0 process from `backend/` on port 8080. Their controller APIs are namespaced as `/api` (Movies), `/events-api/api` (Events), and `/sports-api/api` (Sports), so overlapping endpoint names remain distinct.

The app keeps three separate H2 databases under `backend/data`: Movies at `backend/data/movieeventdb`, Events at `backend/data/events/paymentdb`, and Sports at `backend/data/sports/sportshub`. These are distinct datasets, and Sports Flyway migrations run against the Sports database only.

## What the user sees

- `/` landing page: Movies, Events and Sports cards (each asks you to log in first).
- `/home` after login: the same three cards.
- `/movies` untouched movie booking.
- `/events/*` Events module (dark theme, uses your existing account).
- `/sports` Sports module (turf/court slots, parks, stadium seats), with a slim bar for Home and the bell.
- `/notifications` and the bell: every notification is tagged Movies, Events or Sports, can be filtered, and Events/Sports ones link back to their module.

## How notifications are merged

Events and Sports call `POST /api/notifications/push` on the main API (`frontend/src/services/notify.ts`). The main API stores them with type `EVENTS_*` or `SPORTS_*`; the UI reads the prefix to tag and filter. Pushed today: Events booking confirmed and cancelled, Sports payment success or failure, hold and booking updates, Sports cancellations.

## Security note

The Sports `application.yml` shipped with a Gmail address and app password in plain text. They are removed here; mail now reads `SPRING_MAIL_USERNAME` and `SPRING_MAIL_PASSWORD` from the environment. Revoke that old app password in your Google account.

## Known limits

- Events and Sports keep their own databases and booking records (H2). "My Bookings" for Events is under `/events/my-events`, for Sports under the *My Bookings* tab in `/sports`. They are linked through notifications, not one shared booking table.
- Events and Sports backends do not independently validate the main-app JWT yet; the frontend currently gates module access.
- Port 8080 is the main API; if you change it, update `frontend/vite.config.js`.


## Tendy & Trendy Events update

The old Events frontend module has been replaced with the updated Tendy & Trendy Tickets Events experience, integrated into the existing Tendy & Trendy Tickets React application. The updated module adds Parties & Nightlife, nightlife venue booking and management, staff check-in, and Event Organiser venue discovery/booking while retaining the existing `/events` routes, account gate, shared notifications, and app shell.

Branding now uses the supplied Tendy & Trendy Tickets banner and a midnight-navy / champagne-gold / ivory palette. The service categories represented by the brand are Movie Tickets, Events, Resorts, Amusement Parks, Parties and Pubs.

The Events and Sports code now runs from `backend/` on port `8080`; the frontend keeps distinct `/events-api` and `/sports-api` paths to route module requests safely.

### Frontend setup after extracting

```bash
cd frontend
npm install
npm run build
npm run dev
```

### Services

Run the main API, Events service, Sports service, and frontend using `start.bat` (Windows) or `./start.sh` (macOS/Linux). The Events service reads its JWT signing secret from `jwt.secret` and should match the main API's secret. Supply production payment/email credentials through environment variables; the included local defaults are for development/sandbox only.
