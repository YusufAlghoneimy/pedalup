# Task 3: Stations and Bikes

Read `ai-notes/README.md` first.

**Stories:** US-004 (find stations), US-005 (see bikes), US-012 (free bikes and docks per station)
**Your pages:** `src/pages/Stations.jsx`, `src/pages/Bikes.jsx`
**Branch:** `feature/m4-task3-stations-bikes`

## Stations (`/stations`, riders)
- `GET /api/stations` (rows listed in the README). Load with `usePolling(..., 30000)`.
- Layout on a laptop: `MapBar` + `CampusMap` on the left, the station list on the right (one block, like `MapCheck.jsx`). On a phone: map on top, list under it.
- A search box that filters the list by name.
- One row per station: name, the free-bikes number (`.number`), free docks, and a bar showing free bikes out of `total_docks`. Colour from `stationLevel(station)`: `low` red, `ok` mustard, `empty` cream.
- Clicking a station in the list selects its pin (`selected={{ type: 'station', id }}`) and flies to it (`focus={toLngLat(station)}`); clicking a pin selects the row.
- A headline that says what matters, for example "Library Plaza has the most free bikes" or "No free bikes at Engineering Block".
- Each station row has "See bikes here", which opens `/bikes?station=<id>`.

## Bikes (`/bikes`, riders)
- `GET /api/bikes`, with filters: by station (`?station_id=`) and by status (`?status=`). Read `?station=` from the URL so the Stations link works.
- One row per bike: `bikeCode(bike_id)`, status with `BIKE_STATUS_LABEL`, and its station name (match `station_id` with `GET /api/stations`).
- Next to each **available** bike: an "Unlock" button that opens `/unlock/<bike_id>` (Task 4's page).
- Riders don't need the bike's QR text here.

## Done when
- With the seed data: 4 stations on the map on campus, Dorms shows as low, Engineering Block shows 0, and the list and pins stay in step.
- The bike list filters by station and status, and "Unlock" opens Task 4's page for that bike.
- With the API off, both pages show a clear sentence instead of breaking.

## What was built
(The person who finishes Task 3 writes this.)
