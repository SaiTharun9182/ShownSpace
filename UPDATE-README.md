# Tendy & Trendy Tickets update

Copy the full-stack project folder in this zip over your project (merge, replace when asked). Then restart:

    cd backend  && ./mvnw spring-boot:run
    cd frontend && npm run dev

No new npm packages and no pom changes. Keep your existing `backend/data` folder.

## What changed
1. Rides (Uber / Ola / Rapido) are demo only: no deep links, no embedded live web view, no external calls. Fares, drivers and OTPs are made-up; driver phone numbers are masked.
2. Movies page has a BookMyShow-style side panel: Auditorium Status time bar (appears after a successful booking, with the "Test Cinema States" buttons), Offers (live coupons), Trending / Releasing soon.
3. Demo movies are replaced by 11 films running in Hyderabad now (`backend/.../catalog/RealMovieCatalogService.java`). On the first start the old movies are switched off (not deleted) and fresh showtimes are generated.

## Notes
- Posters: no poster URLs are set, so the app draws a generated poster with the title. Add real URLs in Admin > Movies (Poster URL) or in the `CATALOG` list (last column).
- Runtimes for Drishyam: The Conclusion, Prahaar, Nayyi Navelli, Udta Teer, Clayface, Tom and Jerry, Street Fighter, Aadarsha Kutumbam and #Cult are estimates; only Jailer 2 (165) and Ranabaali (~170) come from reports. Edit the list to correct them.
- To add or change films later, edit `CATALOG` and restart; movies added in the Admin panel are never touched.
- Route and weather (OSRM / Open-Meteo) still call live services as before.
