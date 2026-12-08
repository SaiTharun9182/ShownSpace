# Tendy & Trendy Tickets Frontend

React, TypeScript, and Vite frontend for the movie booking app, including movie discovery, showtimes, seat booking, checkout, e-tickets, and the in-tab travel and weather companion.

## Requirements

- Node.js (LTS recommended)
- npm
- The compatible backend running at `http://localhost:8080` for live movies, shows, seats, bookings, routing, and weather

## Run locally

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. Vite forwards `/api` requests to `http://localhost:8080` as configured in `vite.config.ts`.

Build and preview:

```powershell
npm run build
npm run preview
```

See [BACKEND-CONNECTIVITY.md](./BACKEND-CONNECTIVITY.md) for the API contract, expected database tables, backend configuration, and production connectivity notes.

## Project layout

- `src/components/` — movie, showtime, seat map, booking, companion, navigation, and shared UI
- `src/services/api.ts` — backend API requests
- `src/store/useStore.ts` — shared application state
- `src/types/index.ts` — frontend API and domain types
- `src/data/` — local venue/access reference data
- `src/hooks/` — route and showtime-weather behavior

The backend is intentionally not included in the frontend-only distribution. A backend implementing the documented API is required for end-to-end booking and live companion data.
