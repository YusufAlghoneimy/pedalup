# Task 7: Admin pages

Read `ai-notes/README.md` first.

**Stories:** US-022, US-025 (stations), US-023, US-026 (bikes and fleet), US-027 (reports)
**Your pages:** `src/pages/admin/AdminStats.jsx` (`/admin/stats`, shown as "Overview" in the sidebar), `AdminStations.jsx`, `AdminBikes.jsx`, `AdminReports.jsx`
**Branch:** `feature/m4-task7-admin`

## Back-end addition (you own it)
Add rides per day to `GET /api/admin/stats` in `src/services/reports.service.js`:
- New field `rides_per_day: [{ "day": "2026-12-11", "rides": 3 }, ...]` for the last 7 days (include days with 0), counted from `sessions.start_time`.
- Add a Postman test that the field is an array of 7 items.
Today `/api/admin/stats` returns `{ bikes: { total, by_status }, stations: { total, docks }, rides: { total, active, completed }, complaints: { open, ... }, revenue_total, riders }`.

## Overview (`/admin/stats`): the agreed design
Build it to this description (the design was agreed in the team leader's chat):
- **Headline** at the top saying what needs attention, for example "Two stations are running low on bikes", with the key words in `.headline-band`. No title like "Overview" and no explanation line.
- **Number row:** bikes free to hire, on a ride, in the workshop (maintenance + out of service), open reports. Big `.number` values.
- **Map block:** `MapBar` (title "Campus map", Live time, filter pills "All bikes 8 · Free to hire 5 · On a ride 1 · In the workshop 2", Refresh) on top of `CampusMap`, and a **details panel** on the right of the map (`var(--panel-width)`), all one block. Clicking a pin fills the panel: for a station, free bikes, free docks and its bikes; for a bike, code, status, station or last GPS time.
- **"Needs your attention"**: three lists side by side (stacked on a phone):
  1. *Low bikes* (red header): stations where `stationLevel` is `low` or `empty`.
  2. *Damage reports* (mustard header): open reports from `GET /api/reports?status=open`.
  3. *Repairs* (ink header with mustard text): bikes in `maintenance` or `out_of_service`.
  Each item has a "Show on map" button that selects its pin and flies to it.
- **Rides per day** chart from `rides_per_day`: simple bars in plain SVG or CSS (no chart library), ink bars with the number on top.
- Refresh everything with `usePolling(..., 30000)`.

## Admin: stations (`/admin/stations`)
- List from `GET /api/stations` and a form to add one: `POST /api/stations` `{ station_name, station_type: "campus"|"hub", latitude, longitude, total_docks }` gives `201` with the new station (its docks are created too). 409 if the name exists.
- Let the admin click on `CampusMap` to pick the position, or type it. Show the new pin right away.

## Admin: bikes (`/admin/bikes`)
- List from `GET /api/bikes` with status filters.
- Add a bike: `POST /api/bikes` `{ station_id }` (or `{ dock_id }`) gives `201 { bike, qrImage }`. Show `qrImage` (a data URL) as an `<img>` with a Print button. 409 "No free dock at this station".
- Show any bike's QR: `GET /api/bikes/:id/qr` gives `{ bike_id, qr_code, qrImage }`.
- Change status: `PATCH /api/bikes/:id/status` `{ status: "available"|"maintenance"|"out_of_service" }`. 409 if the bike is on a ride or not docked.

## Admin: reports (`/admin/reports`)
- `GET /api/reports` (optional `?status=open|in_progress|resolved|closed`) gives `{ complaint_id, reference_number, description, photo_url, status, time_stamp, closed_at, rider_id, rider_email, bike_id, bike_qr, station_id, station_name }`.
- A status filter, one row per report, newest first.

## Done when
- With the seed data the Overview shows Dorms as low and Engineering Block with no bikes, B006 riding and B008 out of service on the map, and the three lists.
- An admin can add a station and a bike, print the QR, and move a bike to maintenance and back.

## What was built
(The person who finishes Task 7 writes this.)
