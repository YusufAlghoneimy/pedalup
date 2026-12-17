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
- **Page:** `src/pages/Unlock.jsx` + `Unlock.css`. No API changes; it uses `/bikes/scan`, `/bikes/:id/unlock`, `/stations`, `/bikes?dock_id=` and Task 5's `/rentals/active`.
- **Before anything:** if the rider is already on a ride, the page says "You're already on a ride" with a "Go to my ride" link. Admins get a short note instead (rides are for rider accounts).
- **Two ways side by side:** "Scan the QR code" and "Type the code". The camera starts only when the rider presses "Start camera" (`html5-qrcode` is loaded only then, with the back camera). It stops after a good scan and when the page closes. If the camera fails or is refused, the card says so and points to the typed code, which is always on screen.
- **Typed code:** sent as typed first; if that gives 404, it tries again in capitals, so `qr-b002` works too. The unlock then sends the bike's own `qr_code`.
- **Wrong bike:** on `/unlock/3`, scanning B004's code says "This code is for B004, not B003." with "Unlock B004 instead". Opening another bike's address starts the page fresh (the component is keyed by `bikeId`).
- **Confirm:** a ticket with the bike code, its station (from `/bikes?dock_id=`) and its status, and one big "Unlock bike" button. A bike that isn't free says why (for example "It's in the workshop") and has no unlock button.
- **After unlocking:** the "Unlocked" stamp (the `Stamp` component from Task 2, with its sound; the button click itself is silent), then `/ride` with `state: { rental }` after 1.4 s.
- **Messages:** every 400, 403, 404 and 409 from the README has a plain sentence; "already on a ride" adds the ride link. No device internet: "You need the internet to unlock a bike." API down: the shared "No connection to the server" line.
- **Testing tip:** test the typed code first (`QR-B002`). To try the scan, open the page on a laptop with a webcam and hold up a phone showing a QR code made from the text `QR-B002` (any free QR maker works).
