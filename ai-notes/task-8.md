# Task 8: PWA (install and offline) and deployment

Read `ai-notes/README.md` first.

**Brief:** Section 7 (the PWA parts) and Section 8 (Testing the PWA, Deployment).
**Branch:** `feature/m4-task8-pwa`

## What was built
- **Manifest and service worker** (`frontend/vite.config.js`, `vite-plugin-pwa`): name "PedalUp Smart Bike Rental", short name "PedalUp", standalone, theme `#a71d18` and background `#f6ebd3` (our tokens), icons 192, 512 and maskable 512 in `public/icons/`. Auto update. Every rule has a comment.
- **Caching:** the app files are saved on install, so the app opens offline. `GET` stations, bikes, one bike, `users/me`, `users/me/stats` and `rentals/history` use NetworkFirst (4 second wait, then the saved copy). OpenFreeMap tiles use StaleWhileRevalidate. Every rule is `GET` only, so unlock, end ride, reports and admin changes are never saved. Log out deletes the saved API answers, so the next person on the phone can't see them.
- **Offline page** `public/offline.html`: same colours, no outside files, Try again button. The app itself opens offline from the saved files, so this is the backup page (it opens at `/offline.html`).
- **OfflineBanner:** "You are offline. Showing saved data." in an ink bar while offline. `MapBar` says "Saved copy" instead of the Live time while offline.
- **InstallButton:** a mustard "Install app" button in the sidebar footer and under the Login and Register tickets. `src/pwa/installPrompt.js` is imported first in `main.jsx`, so the browser's `beforeinstallprompt` is caught even when it comes before React has drawn anything. It shows only when the browser says the app can be installed (in a build or on the https site, never in `npm run dev`) and hides after installing. iPhones never send that event: there it's Share > Add to Home Screen.
- **Unlock extras:** "Scan from a photo" reads the QR code from a picture (html5-qrcode `scanFile`), and the phone buzzes once (70 ms) when the Unlocked stamp lands (`Stamp buzz`). Phones without vibration skip it.
- **Loading rows** (`LoadingRows.jsx`) replace the "Loading…" lines on Stations, Bikes, History and the four admin pages.
- **Admin sidebar** in ink with a mustard current page (`.sidebar--admin` in `layout.css`), so admins always see they are on the staff side.
- **Front-end tests** (`npm test`, Vitest + Testing Library + jsdom, `src/test/`): API client, login state and page guards, sidebar per role, offline banner, install button, loading rows, helpers.
- **Deployment:** `render.yaml` (database, API, static app with the index.html rewrite), `npm run db:setup` (`scripts/setup-db.js`, fills an empty database once), and `CORS_ORIGIN` in `src/app.js` so only the deployed app may call the deployed API. Steps in the main README under Deployment.

## Final polish (same branch)
- **Fourth pass:** hand-drawn login artwork (`AuthArt.jsx`, Rough.js); more hand-drawn marks (circled counts on Overview and Stations, underline on Unlock, crossed-out path on 404, hatched chart bars, arrows pointing at the map); the ticket punch now holds the paper between its jaws (lower jaw under the paper) with a sharper snip sound; receipt no longer clipped; the Report stamper covers its mark; rider card and admin pin drop removed; hand-drawn marks redraw to fit and stay put in scrolling panels.
- **Third pass:** stations moved again (Campus, Dorms by the park, Monorail Station by the highway); no jitter when text changes (`SteadyText`, the Bikes headline waits for the matching data, tabular digits, a stable scrollbar gutter); map pages fit the screen with the map always in view; new moments with recorded sounds (ticket punch, ride receipt, scanner sweep; the report stamp says Filed); sidebar links in ticket print with a hover underline and live counts; Sonner note slips, Rough Notation marks, cmdk jump menu, Motion list rows.
- **Second pass:** stations moved to their real spots (`schema/07_campus_stations.sql`: the Engineering Block became Campus, Dorms moved beside the park, Main Gate became the Monorail Station by the highway, Library Plaza merged into Campus); halftone dots removed; buildings drawn exactly on their outlines (no offset shadow); small streets as thin ink lines; the map turns and tilts again, with 3D buildings and standing pins when tilted (Tilt / Flat button); Mac-style dropdown (`Select.jsx`, Radix Select) replaces every `<select>`; focused fields get a mustard hard shadow instead of a floating ring; Refresh keeps one width while it refreshes; clickable things no longer get the blue text highlight.
- **Campus map** rebuilt: printed-poster style (paper texture, ink-edged roads, mustard main roads, campus and grass in halftone dots, buildings with a hard shadow), pins drawn by the map itself (smooth, no pile-ups: names step aside), flat north-up view framed around the pins, no accidental tilting or turning, a Campus button, and a fade-in once it is ready.
- **Motion:** page blocks rise in on every page change (`motion/pageEnter.css`), numbers count up (`components/CountUp.jsx`), the 7-day chart bars grow, and the sidebar's "you are here" block slides between pages.
- **Filled empty spots:** My ride without a ride shows the free bikes on a map and a list; the Overview panel shows the campus at a glance until a pin is picked; Unlock lists the bikes free right now beside the code box; the chart uses the full width; a ticket-style 404 page.
- **Fixes:** seeded rides get their distance, CO2 and calories (`schema/06_seed_ride_metrics.sql`), so Profile totals are right; History shows km per ride; the same status colours on every page; headings with a red band no longer overlap on phones; the temporary map-check page is gone.

## Still to do by the team
- Put the deployed link in the README, and run the Lighthouse PWA check on it.
