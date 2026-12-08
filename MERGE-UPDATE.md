# Tendy & Trendy Tickets — merge update

## What changed
- Replaced the previous Events module frontend with the updated Tendy & Trendy Tickets Events module source.
- Added Parties & Nightlife discovery, venue details, booking, venue management and staff check-in routes.
- Added Event Organiser venue discovery, booking, customer bookings and admin routes.
- Added the supplied Tendy & Trendy Tickets brand banner and changed the app's visible branding.
- Updated the shared logo component and the frontend accent palette to midnight navy, champagne gold and ivory.
- Merged the updated Events/payment-gateway backend source into the existing `events-backend` service.
- Kept the Tendy & Trendy Tickets main API, Movies module, Sports module, and existing frontend route structure.

## Local service mapping
- Main Tendy & Trendy Tickets API/authentication: `http://localhost:8080`
- Events/payment/nightlife/Event Organiser API: `http://localhost:8081`
- Sports API: `http://localhost:8083`
- Frontend: `http://localhost:5173`

The frontend calls the Events service through `/events-api`; Vite proxies that path to port `8081`. The Events service JWT secret must match the main API's `jwt.secret`.

## Start
Use the existing `start.bat` on Windows or `./start.sh` on macOS/Linux. For a fresh frontend install:

```bash
cd frontend
npm install
npm run build
npm run dev
```

The archive intentionally omits `node_modules` and Maven `target` output so dependencies are installed for the target operating system. No production credentials are embedded; supply payment/email secrets through environment variables.

## Validation
The frontend TypeScript check (`npx tsc -p tsconfig.app.json --noEmit`) passed in the merge workspace. A full Vite bundle could not be completed in this Linux workspace because the archived Windows `node_modules` did not contain Rollup's Linux optional binary; a fresh `npm install` on the target machine resolves platform-specific dependencies.
