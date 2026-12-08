# Backend connectivity guide

The Spring Boot backend lives in `../backend` and exposes only a REST API (no static pages). This guide records the API contract the frontend expects. Login and booking use a JWT: send `Authorization: Bearer <token>` (the app does this automatically).

## Frontend setup

Requirements: Node.js and npm.

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

The frontend requests API paths beginning with `/api`. In development, `vite.config.ts` proxies those requests to `http://localhost:8080`. Run the compatible backend on port 8080 while using the app. For production, serve the frontend and route `/api/*` to the backend using a same-origin reverse proxy, or change the frontend API base URL to the deployed backend URL. The current `src/services/api.ts` uses the relative `/api` base path.

Build and preview:

```powershell
npm run build
npm run preview
```

## REST API contract

All endpoints use the `/api` prefix and JSON unless noted otherwise.

| Method | Path | Query/body | Purpose |
|---|---|---|---|
| GET | `/movies` | Optional `language`, `genre` | List movies, optionally filtered |
| GET | `/movies/{id}` | — | Fetch one movie |
| GET | `/movies/{id}/theatres` | Optional `date` (`YYYY-MM-DD`), `city` | Theatres and showtimes for a movie/date/city |
| GET | `/theatres` | Optional `city` | List theatres |
| GET | `/theatres/{id}` | — | Fetch one theatre |
| GET | `/shows/{showId}/seats` | — | Seat layout for a show |
| POST | `/bookings` | JSON booking request (below) | Create a booking for the logged-in user (login required); returns HTTP 201 |
| GET | `/bookings/{bookingCode}` | — | Retrieve a booking by confirmation code |
| GET | `/companion/hub` | `theatreId`; optional `originLat`, `originLon`, `travelMode` (default `driving`), `showTime` (default `19:30`) | Combined theatre, route, and weather information |
| GET | `/companion/theatres/{theatreId}/weather` | Optional `showTime` (default `19:30`) | Theatre weather and showtime forecast |
| GET | `/companion/theatres/{theatreId}/route` | Required `originLat`, `originLon`; optional `travelMode` (default `driving`) | Route from the origin to the theatre |

Booking request example:

```json
{
  "showId": 13,
  "seatNumbers": ["A1", "A2"],
  "customerName": "Guest",
  "customerEmail": "guest@example.com",
  "customerPhone": "+91 98765 43210",
  "snacksIncluded": false,
  "snacksAmount": 0
}
```

`showId`, a non-empty `seatNumbers` list, and a non-empty `customerName` are required. The response includes booking identifiers, movie/show/theatre details, seats, amount, status, and QR payload. An invalid or already sold seat should be reported as a non-2xx response with an error message.

### Response shapes used by the frontend

- **Movie:** `id`, `title`, `synopsis`, `posterUrl`, `backdropUrl`, `genre`, `certification`, `language`, `durationMinutes`, `rating`, `votesCount`, `releaseDate`, `formats`, optional `trailerUrl`.
- **Theatre:** `id`, `name`, `city`, `address`, `latitude`, `longitude`, `amenities`, `cancellationAvailable`.
- **Show:** `id`, `movieId`, `movieTitle`, theatre identity/address/coordinates, `showDate`, `showTime`, `screenName`, `format`, `basePrice`, `totalSeats`, `availableSeats`, `statusCategory`.
- **Seat layout:** `showId`, movie/theatre/screen/date/time/format metadata, `seats[]` and `tierPrices`. Each seat includes `id`, `seatNumber`, `rowName`, `seatIndex`, `tier`, `price`, and `status` (`AVAILABLE`, `SELECTED`, or `SOLD`).
- **Companion hub:** `theatre`, `route`, `weather`, `fetchedAt`, `cached`.
- **Route:** `distanceKm`, `durationMinutes`, `travelMode`, `origin`, `destination`, `polyline` as `[latitude, longitude]` points, `trafficIndicator`, `summary`, `steps`.
- **Weather:** theatre coordinates and name, `radiusKm`, `source`, current conditions, showtime forecast, and hourly forecast. The `source` should identify whether results are from WeatherAPI, Open-Meteo, or a fallback.

The canonical TypeScript interfaces for these payloads are in `src/types/index.ts`; API requests are centralized in `src/services/api.ts`.

## Database tables and relationships

The current Spring Boot backend uses JPA with H2 for local development. Hibernate creates the schema and `data.sql` seeds demo data. A compatible persistent backend should provide these logical tables:

| Table | Main fields | Relationships / purpose |
|---|---|---|
| `movies` | `id`, `title`, `synopsis`, `poster_url`, `backdrop_url`, `genre`, `certification`, `language`, `duration_minutes`, `rating`, `votes_count`, `release_date`, `formats`, `trailer_url` | Movie catalogue |
| `theatres` | `id`, `name`, `city`, `address`, `latitude`, `longitude`, `amenities`, `cancellation_available` | Theatre locations and access metadata |
| `shows` | `id`, `movie_id`, `theatre_id`, `show_date`, `show_time`, `screen_name`, `format`, `base_price`, `total_seats`, `available_seats` | Each show references one movie and one theatre |
| `seats` | `id`, `show_id`, `seat_number`, `row_name`, `seat_index`, `tier`, `price`, `status` | Each seat belongs to a show; status determines bookability |
| `bookings` | `id`, unique `booking_code`, `show_id`, customer fields, `seat_numbers`, `total_amount`, `convenience_fee`, `booking_time`, `status`, `qr_code_data` | Each booking references one show and stores its booked seats |

Seat rows are generated for a show when no seat records exist. Booking must validate every requested seat against its show and current status, then mark the seats sold and update the show's available-seat count atomically.

## Companion services and configuration

- **Routing:** OSRM is called server-side. The current backend defaults to `https://router.project-osrm.org`. It maps driving and two-wheeler requests to OSRM profiles; transit duration is an estimate based on a road route, not a live transit itinerary. Route fallback data is generated if OSRM is unavailable.
- **Weather:** If `WEATHER_API_KEY` is configured, the backend tries WeatherAPI; otherwise, or if it fails, it tries Open-Meteo (no API key). A synthetic fallback is used if both upstream providers are unavailable.
- **Cache:** Companion weather/routes and movie/theatre lists use a Caffeine cache with a 10-minute expiry in the current backend.
- **Database:** The demo backend uses an in-memory H2 database, so data is reset when its process restarts. A production backend should use persistent storage and enforce transaction/locking guarantees for concurrent seat bookings.
- **CORS:** If frontend and backend are on different origins, configure the backend CORS policy for the actual frontend origin. Prefer a same-origin reverse proxy in production.

The map uses Leaflet/OpenStreetMap tiles in the browser. The frontend needs internet access to load map tiles; it does not call external directions or weather providers directly.
