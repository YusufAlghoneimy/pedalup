# Task 4: Unlock a bike (QR scan or typed code)

Read `ai-notes/README.md` first.

**Stories:** US-006 (scan to unlock), US-007 (type the code when the camera fails)
**Your page:** `src/pages/Unlock.jsx` (routes `/unlock` and `/unlock/:bikeId`)
**Branch:** `feature/m4-task4-unlock`

## Flow
1. Scan the bike's QR code with the camera using `html5-qrcode` (already installed), **or** type the code into an "Enter code" field (for example `QR-B002`).
2. `GET /api/bikes/scan/:qrCode` gives the bike row (`bike_id`, `bike_status`, `qr_code`, ...). 404 = "No bike has this code".
3. If the page was opened as `/unlock/:bikeId`, check the scanned bike is that bike; if not, say so.
4. `POST /api/bikes/:id/unlock` with `{ "qr_payload": "<the scanned text>" }` gives `201 { rental: { session_id, bike_id, start_station_id, start_time, ... }, lock: { command: "UNLOCK" } }`.
5. Then `navigate('/ride')`. The Ride page (Task 5) loads the active ride from the API, so you don't need to pass anything. You may also pass `state: { rental }` to make it faster.

## Messages (never crash)
- 400 "Invalid QR code", 404 bike not found, 403 "Your account is blocked",
- 409 "Bike is in_use" / "Bike is maintenance" (show it as plain words with `BIKE_STATUS_LABEL`) and 409 "You already have an active rental" (offer a link to `/ride`),
- camera permission refused: show the "Enter code" field right away,
- offline: "You need the internet to unlock a bike."

## Notes
- Stop the camera (`html5QrCode.stop()`) when the page closes and after a successful scan.
- Unlocking must never be cached by the service worker (Task 8 handles caching; just don't add your own).
- Show the bike as `bikeCode(bike_id)` once you know it, with a big "Unlock bike" button to confirm.

## Done when
- Typing `QR-B002` unlocks bike 2 for a rider with no active ride and opens `/ride`.
- Trying again shows the 409 message with a link to the ride.

## What was built
(The person who finishes Task 4 writes this.)
