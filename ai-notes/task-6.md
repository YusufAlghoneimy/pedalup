# Task 6: Ride history and Report damage

Read `ai-notes/README.md` first.

**Stories:** US-021 (my ride history), US-018 (report a damaged bike or station)
**Your pages:** `src/pages/History.jsx`, `src/pages/Report.jsx`
**Branch:** `feature/m4-task6-history-report`

## History (`/history`, riders)
- `GET /api/rentals/history` gives the rider's rides, newest first:
  `{ session_id, bike_id, session_status, start_station, end_station, start_time, end_time, duration_minutes, distance_km, co2_saved_g, calories_burned }`.
- One card per ride: date and time, "Main Gate to Library Plaza", minutes, km, and `bikeCode(bike_id)`.
- `session_status` can be `active` (show "On this ride now" with a link to `/ride`), `completed` or `cancelled` (show a pill).
- Empty: "No rides yet" and a link to `/stations`.
- Dates: `new Date(start_time).toLocaleString()`; the API sends UTC.

## Report damage (`/report`, riders)
- Pick what is damaged: a bike (dropdown filled from `GET /api/bikes`, shown with `bikeCode`) **or** a station (from `GET /api/stations`).
- A description box (required).
- `POST /api/reports` with `{ bike_id }` or `{ station_id }` plus `{ description }` gives `201` with the report, including `reference_number` like `CMP-0005`.
- On success show the reference number big, with "We've passed this to the bike team".
- Messages: 400 "description is required" / "Provide bike_id or station_id", and offline: "You need the internet to send a report." Reports are never saved for later.

## Done when
- A rider sees their seeded rides (log in as a rider who has rides, or make one with Tasks 4 and 5).
- Sending a report shows the new CMP number, and an admin sees it on `/admin/reports` (Task 7).

## What was built
- **History:** `src/pages/History.jsx` + `History.css`. No API changes.
  - Headline counts finished rides and their minutes ("1 ride and 90 minutes on a bike"); "No rides yet" with "Find a bike" when there are none.
  - One row per ride, newest first: day and time, "Main Gate to Library Plaza", `bikeCode`, km when the API has it, and the minutes as a big number.
  - The ride still going is highlighted with "On this ride now" and "Go to my ride"; cancelled rides get a "Cancelled" pill.
  - Each finished ride has "Report a problem", which opens `/report?bike=<id>&ride=<session_id>`.
- **Report damage:** `src/pages/Report.jsx` + `Report.css`.
  - "A bike" or "A station" pills, then a dropdown (bikes show where they are docked), and "What's wrong?".
  - Opened from History, the bike is already picked and the report is linked to that ride (`session_id`).
  - On success: the report's ticket with its CMP number and the "Received" stamp (the `Stamp` component, with its sound; the Send report click itself is silent).
  - Messages: nothing picked, empty description, offline ("You need the internet to send a report.") and API errors. Nothing is saved for later.
- **Admins:** History says rides belong to rider accounts; Report damage points to `/admin/reports` (the API only takes reports from riders).
