# Task 5: Active ride and ride summary

Read `ai-notes/README.md` first.

**Stories:** US-008 (track my ride), US-011 (end the ride and see the summary)
**Your page:** `src/pages/Ride.jsx` (route `/ride`). You may add a summary view inside it or a new page.
**Branch:** `feature/m4-task5-ride`

## Back-end addition (you own it)
Add `GET /api/rentals/active` for riders: the rider's ride with `session_status = 'active'`.
- Answer `200` with `{ session_id, bike_id, start_station_id, start_station, start_time }`, or `200 null` when there is no active ride.
- Put it in `src/services/rentals.service.js`, `src/controllers/rentals.controller.js` and `src/routes/rentals.routes.js` (protected for riders like `/history`).
- **Register the route before any `/:id` route** so "active" is not read as an id.
- Add a Postman request with tests (200 with a ride, 200 null without one, 401 without a token) to `postman/pedalup.postman_collection.json`.

## Ride page
- On load: `GET /api/rentals/active`. No ride: "You're not on a ride" and a link to `/stations`.
- A running timer from `start_time` (update every second on screen; no API call for that).
- `CampusMap` with the bike's pin: poll `GET /api/bikes/:id/location` every 5 seconds with `usePolling(..., 5000)`. It gives `{ bike_id, bike_status, latitude, longitude, last_location_at }`. Pass it as `bikes={[location]}` and keep the map following it with `focus`.
- Show the stations too (`GET /api/stations`), so the rider sees where to return the bike.

## End the ride
- Pick a return station from those with `docks_available > 0`, then `POST /api/rentals/:sessionId/end` with `{ "end_station_id": 3 }` (you may also send `distance_km` if you measure it).
- Answer: `{ rental: { session_id, end_station_id, start_time, end_time, duration_minutes, distance_km, co2_saved_g, calories_burned, ... }, lock: { command: "LOCK" } }`.
- 409 "Station is full, try another station"; 409 "This ride has already ended".
- Summary: minutes, km, CO2 saved (show grams as kg when it is 1000 g or more) and calories, as big `.number` cards, with "Back to stations".

## Test it
- Log in as a rider, unlock a bike (Task 4, or Postman), open `/ride`, and run `node scripts/gps-simulator.js <bikeId>` from the project root. The pin should move on campus.

## What was built
- **API:** `GET /api/rentals/active` (riders only) in `rentals.service.js` (`active`), `rentals.controller.js` and `rentals.routes.js`, registered before `/:id/end`. Answers the ride or `null`.
- **Postman:** in the Rentals folder, "Active ride - during the ride" (200, the ride just unlocked), "Active ride - no token" (401) and, after "End ride", "Active ride - after the ride" (200 `null`).
- **Page:** `src/pages/Ride.jsx` + `Ride.css`.
  - No ride: "You're not on a ride" and a "Find a bike" link to `/stations`. Admins get a short note (the endpoint is for riders).
  - On a ride: the ride meter (an ink panel with mustard digits, counted on screen every second), the map following the bike (`usePolling` every 5 s, `focus` + `focusZoom={16.4}`), and "Return to": stations nearest first, full ones disabled, the nearest with a free dock picked for you. Pressing a station's pin on the map picks it too.
  - The page adds up the GPS distance while it is open (kept in `sessionStorage` per ride, steps under 10 m ignored) and sends it as `distance_km` when it is longer than the straight line between the two stations.
  - Both 409 messages are shown under the button. "Station is full" reloads the dock counts; "already ended" swaps the button for "See your rides".
  - Summary: four `.number` cards (minutes, km, CO2 in g, or kg from 1000 g, kcal), a ride ticket with From and To, the "Returned" stamp (the `Stamp` component from Task 2, with its sound; the End ride click itself is silent), and "Back to stations".
- **Shared map fixes (small, in `components/map/`):**
  - `CampusMap.jsx`: pins kept MapLibre's own marker classes, so each pin is placed by MapLibre. Before, every pin after the first was pushed down by the pins before it.
  - `CampusMap.css`: `.campus-map .campus-map__canvas`, so MapLibre's CSS can't shrink the drawing area (the map's middle sat too high).
  - `CampusMap.jsx`: new optional `focusZoom` prop (default 17.2, as before).
- **Testing tip:** `scripts/gps-simulator.js` keeps moving the bike north-east and never stops, so after a few minutes it leaves campus and the map can't centre on it any more. Restart the simulator to bring it back to Main Gate.
