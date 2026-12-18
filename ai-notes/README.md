# Notes for each teammate's AI (Milestone 4)

These files are for the AI helper that each teammate uses (Claude, ChatGPT, Copilot and so on).
**Teammate:** give your AI this file and the file for your task, then ask it to build your task.
**AI:** read this whole file first, then your `task-N.md`. Follow both exactly.

This folder is temporary. We delete it before the final submission, when the proper README is written.

## What Task 1 already gives you

The app in `frontend/` runs with `npm install` then `npm run dev` (see the main README).
Do not rebuild any of this; use it.

| Part | File | Use it like this |
|---|---|---|
| API client | `src/api/client.js` | `import client, { errorMessage } from '../api/client.js'`, then `client.get('/stations')`. The token is added for you. Never use `fetch` or a second axios instance. |
| Error text | `errorMessage(err)` in the same file | Turns any failed call into one readable sentence for the page. |
| Logged-in user | `src/context/AuthContext.jsx` | `const { user, login, logout } = useAuth()`. `user` is `{ id, role, email }` or `null`. |
| Route guard | `src/components/ProtectedRoute.jsx` | Already wraps every page in `App.jsx`. Don't add your own checks. |
| App shell | `src/components/Sidebar.jsx` | The red sidebar. Your page only renders what goes inside `<main className="page">`. |
| Campus map | `src/components/map/CampusMap.jsx` | The only map in the app. Read the comment at the top of the file. |
| Map bar | `src/components/map/MapBar.jsx` | The dark bar above a map: title, Live time, filter pills, Refresh. |
| Map helpers | `src/components/map/campus.js` | `toLngLat(row)`, `stationLevel(station)`, `bikeCode(id)` ("B006"), `BIKE_STATUS_LABEL`. |
| Live data | `src/hooks/usePolling.js` | `usePolling(loadFunction, 30000)` gives `{ data, error, loading, updatedAt, refresh }`. |
| Design tokens | `src/styles/tokens.css` | Every colour, font, border, shadow and size. |
| Shared classes | `src/styles/base.css` | `.card`, `.button` (+ `--dark`, `--highlight`, `--ghost`, `--small`), `.form`, `.field`, `.pill` (+ `--red`, `--mustard`, `--ink`, `--pink`), `.number`, `.eyebrow`, `.muted`, `.error`, `.headline-band`. |
| Loading rows | `src/components/LoadingRows.jsx` | `<LoadingRows rows={4} label="Loading bikes…" />` while a list loads (grey rows, no animation). Added in Task 8. |
| Online or not | `src/hooks/useOnline.js` | `const online = useOnline()`: `false` while there is no connection. Added in Task 8. |
| Working example | `src/pages/Stations.jsx` | Shows CampusMap, MapBar and usePolling used together. Copy its pattern. |

## Team rules (all tasks)

1. **Branch from the newest `main`**, named like `feature/m4-task3-stations`. One pull request per task, reviewed and approved by a teammate before merging.
2. **Only change your own pages** (listed in your task file) and new files you create for them. If you truly need to change a shared file (`App.jsx`, `client.js`, `tokens.css`, `base.css`, `Sidebar.jsx`, the map files), keep the change small and say so in the pull request.
3. **Call the API only through `client`** from `src/api/client.js`.
4. **No hard-coded colours, fonts or shadows.** Use `var(--...)` from `tokens.css`. Put a page's own CSS in a file next to the page (for example `Stations.css`, imported by `Stations.jsx`) and use only token variables in it.
5. **Every page handles four states:** loading, error (show `errorMessage(err)` in `<p role="alert" className="error">`), empty (a plain sentence like "No rides yet") and the normal state. Nothing may crash when the API is off.
6. **Phones first.** Check each page at 375px wide and on a laptop. The sidebar already turns into a top bar on phones.
7. Plain JavaScript and JSX, React 19, React Router 7. No TypeScript, no Tailwind, no UI kits, no extra map library.
8. Run `npm run lint`, `npm test` and `npm run build` inside `frontend` before opening the pull request. All three must pass.
9. In the pull request, list the user stories your page covers (for example "US-004, US-012").

## The look ("Late-night / Box office")

Match what Task 1 set up, so all pages feel like one app:
- Cream page (`--color-bg`), paper cards (`.card`) with a 3px ink border and a hard offset shadow.
- Headings in Bowlby One, UPPERCASE (`h1`, `h2`, `h3` already do this). Big numbers use `.number` (Anybody, condensed). Body text is Chivo.
- Red (`--color-accent`) is for the main action and for "low" or "problem". Mustard (`--color-highlight`) is for "has bikes" and highlights. Ink bars carry mustard text.
- One short, plain headline that says what matters, for example "Two stations are running low on bikes". Put the key words in `<span className="headline-band">`.
- No explanation lines under headings, no emoji, no drawn icons or bike pictures, no gradients or glows. Words and numbers do the work.
- Buttons say what they do: "Unlock bike", "End ride", "Send report".

## API facts that catch people out

- **Coordinates come back as text** (`"30.003000"`). Use `toLngLat(row)` from `campus.js`, or `Number(...)`.
- Errors come back as `{ "error": "..." }` with a status code. `errorMessage(err)` reads it for you.
- `GET /api/stations` rows: `station_id, station_name, station_type, latitude, longitude, total_docks, docks_available, free_bikes`.
- `GET /api/bikes` rows: every bike column plus `station_id` (`null` when the bike is not in a dock). Filters: `?status=available|in_use|maintenance|out_of_service`, `?station_id=`, `?dock_id=`.
- Bike statuses: `available`, `in_use`, `maintenance`, `out_of_service`. Show them with `BIKE_STATUS_LABEL`.
- QR codes in the seed data look like `QR-B002`. New bikes get `PEDALUP-BIKE-<uuid>`.
- Test accounts: admin `admin@giu-uni.de` / `Admin12345`. Register a rider with any `@giu-uni.de` e-mail.
- The seed data puts the 4 stations and the bikes on the real GIU campus. Run `node scripts/gps-simulator.js` from the project root to move bike 6 (the one on a ride).

## Map rules

- Use `CampusMap` for every map. Pass stations as `stations`, and only bikes **not** in a dock as `bikes` (docked bikes are counted on their station's pin).
- Refresh map data with `usePolling(..., 30000)`, and show `MapBar` with `updatedAt` and `refresh`.
- `onSelect` tells you which pin was clicked; show its details in a panel beside the map (about `var(--panel-width)` wide on a laptop, under the map on a phone).
- The map needs the internet for its streets; the pins and your lists must still work without it.

## When you finish your task

Before you merge, add a short note at the bottom of your task file under "What was built",
so the next AI knows what exists (file names, new components, anything other tasks can reuse).
