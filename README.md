<p align="center"><img src="docs/assets/overview.jfif" alt="PedalUp" width="100%"></p>

<p align="center">
  <a href="README.md"><img src="docs/assets/nav-overview-active.png" alt="Overview" width="200"></a>
  <a href="docs/milestone-1/README.md"><img src="docs/assets/nav-milestone-1.png" alt="Milestone 1" width="200"></a>
  <a href="docs/milestone-2/README.md"><img src="docs/assets/nav-milestone-2.png" alt="Milestone 2" width="200"></a>
  <a href="docs/milestone-3/README.md"><img src="docs/assets/nav-milestone-3.png" alt="Milestone 3" width="200"></a>
</p>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/ride-night.svg"><img src="docs/assets/ride.svg" alt="PedalUp: the campus cat rides its bike down the campus street" width="100%"></picture></p>

<a id="overview"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-overview-night.webp"><img src="docs/assets/head-overview.webp" alt="Project Overview" width="100%"></picture></h3>

PedalUp rents bikes to GIU students and staff. A rider signs up with a university email, picks a station on the map, scans the QR code on a bike and rides. Minutes are billed as they are used, a ride may last one hour before the higher rate starts, and the bike goes back into a free dock at any of the five stations. Admins keep the fleet running, and the operating company sets the prices.

The project is built in milestones. Each one has its own page, reachable from the buttons above.

<p align="center"><img src="docs/assets/steps.webp" alt="How a ride goes: 1 Unlock, scan the QR on the bike or type its code. 2 Ride anywhere on campus. 3 Drop it at any station with a free dock. 4 Receipt with your time, km, CO2 and calories." width="100%"></p>

<a id="run"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-run-night.webp"><img src="docs/assets/head-run.webp" alt="See It Run" width="100%"></picture></h3>

<p align="center"><a href="docs/assets/pedalup-demo.mp4"><img src="docs/assets/pedalup-demo.webp" alt="PedalUp running: logging in, finding a station, unlocking a bike, riding, the receipt, a damage report and the admin side" width="100%"></a></p>

<p align="center"><a href="docs/assets/pedalup-demo.mp4"><img src="docs/assets/btn-video.png" alt="Watch the full video with sound" width="300"></a></p>

Every action that matters gets its own small moment, and each one has a sound recorded by a person.

<table>
<tr>
<td width="25%" align="center"><img src="docs/assets/moment-stamp.webp" alt="A rubber stamp comes down on the login ticket: Admitted" width="100%"><br><b>Log in</b></td>
<td width="25%" align="center"><img src="docs/assets/moment-punch.webp" alt="A ticket punch bites the bike's ticket" width="100%"><br><b>Unlock</b></td>
<td width="25%" align="center"><img src="docs/assets/moment-receipt.webp" alt="The ride receipt prints beside a drawing of the trip" width="100%"><br><b>End a ride</b></td>
<td width="25%" align="center"><img src="docs/assets/moment-plane.webp" alt="A paper plane carries the damage report away" width="100%"><br><b>Report damage</b></td>
</tr>
</table>

<table>
<tr><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-login-night.webp"><img src="docs/assets/screen-login.webp" alt="Log in" width="100%"></picture><br><b>Log in</b></td><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-stations-night.webp"><img src="docs/assets/screen-stations.webp" alt="Find a bike on the real campus map" width="100%"></picture><br><b>Find a bike on the real campus map</b></td></tr>
<tr><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-unlock-night.webp"><img src="docs/assets/screen-unlock.webp" alt="Unlock it" width="100%"></picture><br><b>Unlock it</b></td><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-receipt-night.webp"><img src="docs/assets/screen-receipt.webp" alt="Ride, and get a receipt" width="100%"></picture><br><b>Ride, and get a receipt</b></td></tr>
<tr><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-history-night.webp"><img src="docs/assets/screen-history.webp" alt="Fill the ten-ride card" width="100%"></picture><br><b>Fill the ten-ride card</b></td><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/screen-admin-night.webp"><img src="docs/assets/screen-admin.webp" alt="Admins run the fleet" width="100%"></picture><br><b>Admins run the fleet</b></td></tr>
</table>

<a id="milestones"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-milestones-night.webp"><img src="docs/assets/head-milestones.webp" alt="The Milestones" width="100%"></picture></h3>

<p align="center">
  <a href="docs/milestone-1/README.md"><img src="docs/assets/thumb-milestone-1.webp" alt="Milestone 1 wireframes" width="48%"></a>
  &nbsp;
  <a href="docs/milestone-2/README.md"><img src="docs/assets/thumb-milestone-2.webp" alt="Milestone 2 ERD" width="48%"></a>
</p>

**[Milestone 1, Requirements.](docs/milestone-1/README.md)** A structured interview with the client, requirements written by the team and checked against an AI draft, and a final backlog of 30 user stories with acceptance criteria and wireframes.

**[Milestone 2, Database design.](docs/milestone-2/README.md)** A crow's foot ERD of 19 tables and the PostgreSQL scripts that build it, with constraints, indexes and seed data. Every Must story maps to at least one table.

**[Milestone 3, Backend API.](docs/milestone-3/README.md)** A Node.js and Express API on the Milestone 2 database: registration and JWT login, stations, bikes with QR codes, unlocking a bike and ending the ride with its CO2 and calorie results, the smart lock and live GPS location, damage reports and fleet statistics. Every endpoint is tested in one Postman collection.

**[Milestone 4, Frontend.](#frontend)** The rider app and the admin dashboard in React, installable on a phone and usable offline for the pages that only read. It is the part you see moving above.

<a id="architecture"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-architecture-night.webp"><img src="docs/assets/head-architecture.webp" alt="System Architecture" width="100%"></picture></h3>

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#fff8e8','primaryBorderColor':'#1f140c','primaryTextColor':'#1f140c','secondaryColor':'#f5d98b','tertiaryColor':'#f6ebd3','lineColor':'#a71d18','clusterBkg':'#f5d98b','clusterBorder':'#1f140c','titleColor':'#1f140c','edgeLabelBackground':'#f6ebd3','actorBkg':'#a71d18','actorBorder':'#1f140c','actorTextColor':'#f6ebd3','actorLineColor':'#a71d18','signalColor':'#a71d18','signalTextColor':'#a71d18','noteBkgColor':'#f5d98b','noteBorderColor':'#1f140c','noteTextColor':'#1f140c','labelBoxBkgColor':'#e9ac1c','labelBoxBorderColor':'#1f140c','labelTextColor':'#1f140c','loopTextColor':'#a71d18','activationBkgColor':'#e9ac1c','activationBorderColor':'#1f140c'}}}%%
flowchart LR
    R["Rider app"]:::client -->|"HTTPS + JWT"| MW
    A["Admin dashboard"]:::client -->|"HTTPS + JWT"| MW
    D["Bike lock and GPS"]:::client -->|"device key"| MW
    subgraph API["Express API"]
        direction LR
        MW["Middleware"] --> C["Controllers"] --> S["Services"]
    end
    S -->|"SQL"| DB[("PostgreSQL")]
    classDef default stroke-width:2px,font-weight:600;
    classDef client fill:#a71d18,stroke:#1f140c,color:#f6ebd3,stroke-width:2px,font-weight:600;
```

Riders and admins log in and send a token with every request. The lock and the GPS unit on each bike have no login, so they identify themselves with a shared device key. All three reach the same API, which is the only part of the system allowed to touch the database.

<a id="team"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-team-night.webp"><img src="docs/assets/head-team.webp" alt="The Team" width="100%"></picture></h3>

<p align="center"><img src="docs/assets/team.webp" alt="Eight rider passes, one for each member of the team. The names and IDs are in the table below." width="100%"></p>

<details>
<summary><b>The same list as text</b></summary>

| # | Name | Student ID |
|:-:|---|:-:|
| 01 | Omar Khalaf | 16007086 |
| 02 | Yahia Amr | 16010064 |
| 03 | Yusuf Sherif | 16009152 |
| 04 | Ziad Bahaa | 16009569 |
| 05 | Ahmed Mohamed | 16020371 |
| 06 | Aley Shaheer | 16005419 |
| 07 | Yusuf Osama | 16009255 |
| 08 | Omar Khashaba | 16002667 |

</details>

<a id="structure"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-structure-night.webp"><img src="docs/assets/head-structure.webp" alt="Repository Structure" width="100%"></picture></h3>

```text
pedalup/
├── README.md                  this page
├── docs/
│   ├── milestone-1/           requirements and user stories
│   ├── milestone-2/           ERD and database design
│   ├── milestone-3/           backend API
│   ├── images/                screenshots, diagrams, wireframes
│   ├── assets/                banner, headings, demo video and pictures for these pages
│   ├── copilot/               GitHub Copilot screenshots
│   ├── erd.png                exported ERD image
│   └── erd.drawio             editable ERD source
├── schema/                    SQL scripts, run in numeric order
├── src/                       the API: routes, middleware, controllers, services
├── frontend/                  the React app (Vite): pages, components, styles
├── postman/                   Postman collection (v2.1 export)
├── scripts/                   GPS simulator and admin helper
├── .env.example               settings to copy into .env
└── package.json               dependencies and npm scripts
```

<a id="backend"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-backend-night.webp"><img src="docs/assets/head-backend.webp" alt="The Backend" width="100%"></picture></h3>

### How to Run

1. **Database.** Create an empty PostgreSQL database named `smart_bike_rental` in pgAdmin and run the scripts in [`schema/`](schema) in order, `01` to `07`. Script `05` adds the test admin `admin@giu-uni.de` with the password `Admin12345`, `06` gives the seeded rides their distance, CO2 and calories, and `07` puts the stations at their real places (Campus, Dorms by the park, Monorail Station by the highway).
2. **Install.** Run `npm install` in the repository folder.
3. **Configure.** Copy `.env.example` to `.env` and put your PostgreSQL password into `DATABASE_URL`.
4. **Start.** Run `npm run dev`. The terminal prints `Database connected successfully.` and `Server listening on port 3000`, and `http://localhost:3000/api/health` answers.

### Postman

**[Open the collection in Postman](https://www.postman.com/yusuf-alghoneimy-7917892/workspace/pedalup-smart-bike-rental-api/collection/60199088-614de3f1-a5b3-4682-989c-0f0925810a88?action=share&creator=60199088)**, or use the export in [`postman/pedalup.postman_collection.json`](postman/pedalup.postman_collection.json): import it in Postman and run it with the Collection Runner while the API is running: 60 requests in six folders, one per API group, with 91 assertions that all pass. The [Milestone 3 page](docs/milestone-3/README.md#testing-the-api) explains the folders.

### Endpoints and User Stories

<details>
<summary><b>Open the list: 23 endpoints, who may call them and which story they cover</b></summary>

| Method | Endpoint | Access | Purpose | Story |
|:-:|---|:-:|---|:-:|
| `GET` | `/api/health` | public | Server and database check | |
| `POST` | `/api/auth/register` | public | Create a rider account with a GIU email | US-001 |
| `POST` | `/api/auth/login` | public | Log in and receive a token | US-003 |
| `GET` | `/api/users/me` | token | Own profile | US-021 |
| `PATCH` | `/api/users/me` | rider | Update name and phone | US-021 |
| `GET` | `/api/users/me/stats` | rider | Distance, CO2 saved and calories | US-021 |
| `GET` | `/api/stations` | token | Stations with free bikes and docks | US-004 |
| `POST` | `/api/stations` | admin | Add a station and its docks | US-022 |
| `GET` | `/api/bikes` | token | List and filter bikes | US-005 |
| `POST` | `/api/bikes` | admin | Register a bike and its QR code | US-023 |
| `PATCH` | `/api/bikes/:id/status` | admin | Maintenance or available | US-023 |
| `GET` | `/api/bikes/:id` | token | One bike | US-005 |
| `GET` | `/api/bikes/:id/qr` | admin | QR image to print on the bike | US-023 |
| `GET` | `/api/bikes/scan/:qrCode` | token | Find the bike behind a scanned QR code | US-006 |
| `POST` | `/api/bikes/:id/unlock` | rider | Scan, unlock and start the ride | US-006 |
| `GET` | `/api/bikes/:id/lock-status` | device | Lock asks whether to open | US-006 |
| `POST` | `/api/bikes/:id/location` | device | Bike reports its position | US-026 |
| `GET` | `/api/bikes/:id/location` | token | Last known position | US-026 |
| `POST` | `/api/rentals/:id/end` | rider | Dock, lock and close the ride | US-011 |
| `GET` | `/api/rentals/history` | rider | Own past rides | US-021 |
| `POST` | `/api/reports` | token | Report a damaged bike | US-018 |
| `GET` | `/api/reports` | admin | All reports | US-027 |
| `GET` | `/api/admin/stats` | admin | Fleet summary | US-025, US-026 |

The [Milestone 3 page](docs/milestone-3/README.md) explains every endpoint with examples and test results.

</details>

<a id="frontend"></a>
<h3><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/head-frontend-night.webp"><img src="docs/assets/head-frontend.webp" alt="The Frontend" width="100%"></picture></h3>

The rider app and the admin dashboard are one React app, built with Vite, in [`frontend/`](frontend). It talks to the API above through one Axios client that sends the login token with every request.

### How to Run

1. **Start the API.** Follow the Backend steps above and keep `npm run dev` running.
2. **Install.** Open a second terminal, go into `frontend` and run `npm install`.
3. **Configure.** Copy `frontend/.env.example` to `frontend/.env`. It points the app at `http://localhost:3000/api`.
4. **Start.** Run `npm run dev` inside `frontend` and open `http://localhost:5173`. Log in with the test admin `admin@giu-uni.de` / `Admin12345`, or register a rider.

**Deployed app:** link added after deployment (see [Deployment](#deployment)).

**Tests.** Run `npm test` inside `frontend`. The tests (Vitest and Testing Library, in `src/test/`) check the API client, the login state and page guards, the sidebar for each role, the offline banner, the install button and the small helpers.

### How the App Is Organised

<details>
<summary><b>Open the list: every part of the app and the file it lives in</b></summary>

| Part | File | What it does |
|---|---|---|
| API client | `src/api/client.js` | One Axios instance with the API address from `.env`. Adds `Authorization: Bearer <token>` to every request, and on a 401 clears the token and opens the login page. |
| Login state | `src/context/AuthContext.jsx` | Keeps the logged-in user (id and role from the token, plus the e-mail for the sidebar) with `login()` and `logout()`. An expired token counts as logged out. |
| Route guard | `src/components/ProtectedRoute.jsx` | Without a login it opens the login page. A rider who opens an admin page is sent to the stations page. |
| App shell | `src/components/Sidebar.jsx`, `src/styles/layout.css` | The red sidebar with the pages of the user's role, the user's e-mail and Log out. On phones it becomes a top bar with a Menu button. |
| Moments | `src/components/moments/` | Short moments after a rider's own action, each with one recorded sound: a ticket punch on Unlock, the ride receipt printing and being torn off, a red scanner line when a QR code is read, a paper plane that carries a damage report away, and a shop shutter that rolls down on Log out. The rubber stamp comes down on Login, Register, Report and, for admins, on a bike whose status changes. Sound credits: `frontend/public/sounds/CREDITS.md`. |
| Map pages fit the screen | `src/styles/layout.css` (`.screen`, `.split`) | On a laptop, pages with a map are exactly the window's height: the map stays in view and only the list beside it scrolls. |
| Login artwork | `src/components/AuthArt.jsx`, `src/components/sceneTime.js`, `src/components/SceneButton.jsx`, `src/components/BrandMark.jsx` | A hand-drawn view of the GIU campus on its hill, a monorail that glides behind the ticket along its curved track, and a PedalUp bike station by the red bike lane, with hand-drawn bushes, flowers, ferns, tulips and trees all over the grass. Day, evening or night: it follows the computer's clock, and pressing the sun or the moon (or the small button on the ticket's stub) moves it on; the sky fades, the sun sets behind the track and the moon rises. A few small clouds drift high up, a flock flies over, two sparrows on the track fly off when a train comes, the trees sway and drop a leaf, the departure board counts down to the next train, a bay light blinks when a bike is returned, and a cat asleep on the station roof wakes for trains and looks over while you type your password. GIU's windows light up as you type your e-mail. A wrong login flashes the bay lights red; a good one turns them green. Soft birdsong by day, a breeze in the evening, a low hush of night air at night, the rails, now and then the horn and a bike bell. Once drawn in, the still drawing is shown as one picture and everything that moves is moved by the graphics card; on a computer that can't keep up the scene calms down by itself. On a laptop the page never scrolls; the ticket shrinks to fit if it must (`hooks/useFitToScreen.js`). |
| Hand-drawn kit | `src/components/doodle/` | `kit.js` draws hand-drawn shapes and things with Rough.js (MIT); `Doodle.jsx` puts a drawing on a page and draws it in once. Also `DoodlePen.jsx` (a pot of pens: pick one up and draw on any page), the drawings on empty pages (no rides yet, no bikes, 404) and small touches: the tick after saving your profile, the paper clip on a sent report, a NEW burst on the station or bike just added, ink sparks when a number finishes counting, and a nudge on a Low pill. |
| The street | `src/components/world/` | On a laptop, every signed-in page stands on one long hand-drawn campus street, and each page has its own stop: the station, the bike shop, the workshop, the box office. Changing page rides there with the campus cat. The cat looks at the pointer, naps when nothing happens and says how many bikes are free when pressed. Pressing the sun or the moon changes the time of day. Everything is drawn once and then only moved, so it stays smooth. |
| Data drawings | `src/components/deco/`, `StationClock.jsx`, `src/components/map/traffic.js` | Drawings that show real numbers: dock rails with a bike in each taken dock, a ten-ride punch card, the route of each ride, a distance counter, tally marks, a station clock with the real time, and small cars driving the map's real roads. |
| Animated icons | `src/components/icons/`, `src/components/doodle/frames.js` | Small hand-drawn icons that move frame by frame like little GIFs (each frame drawn again by hand, so the lines shimmer): wheels turn, the padlock opens, the stopwatch ticks, the bell rings, the flame flickers. Every movement is one smooth loop with no jump. In the sidebar, the Overview numbers, the ride summary, the buttons and the Live time. The Motion button (sidebar, and under the login ticket) turns moving pictures on or off. Motion is on by default and the choice is remembered. |
| My ride sketch | `src/components/map/rideSketch.js`, `MapExtras.jsx` | On the live ride map: your real route drawn by hand from the GPS points, circles round where you started and where you are now, time checkpoints, km so far, a compass that turns with the map, a scale bar, and ink rings at the nearest station. |
| Trip sketch | `src/components/TripSketch.jsx` | Beside the ride receipt: the start and end stations drawn from the real ride, the times, the distance, which ride number this is, a speedometer at your average speed, and arrows to the CO₂ and calories on the receipt. |
| Small helpers | `Toasts.jsx`, `Annotate.jsx`, `Sketch.jsx`, `CommandMenu.jsx`, `SteadyText.jsx`, `src/motion/rows.js` | Note slips after an action (Sonner), hand-drawn circles, underlines and cross-outs (Rough Notation), hand-drawn chart bars and arrows (Rough.js), Ctrl + K to jump to a page or station (cmdk), labels that change wording without changing size, and list rows that glide when a filter changes (Motion). All MIT. |
| Dropdowns | `src/components/Select.jsx` | Our dropdown, built on Radix Select (MIT): opens with the picked option on top of the button, like a Mac menu, and works with the keyboard and screen readers. |
| Campus map | `src/components/map/` | One map of the real GIU campus for every page that needs one (MapLibre with free OpenFreeMap street data, no API key), drawn in our own printed-poster style: paper and ink, mustard main roads, thin ink lanes and crisp building outlines (`mapStyle.js`, pins drawn in `mapArt.js`). The map turns and tilts; tilted, the buildings stand up in 3D and the station tokens stand on stems like real pins. The map draws the pins itself, so they move smoothly and station names step aside instead of covering other pins. Station tokens show free bikes, bike tags show each loose bike's status, Tilt leans the map into 3D and Campus brings back the flat view of every pin. `MapBar` is the dark bar above a map. |
| Live data | `src/hooks/usePolling.js` | Loads data, then loads it again every 30 seconds while the page is open, so the map and the lists stay current. |
| Design tokens | `src/styles/tokens.css` | Every colour, font, border, shadow and size in one file, used by all pages. |
| Fonts | `src/main.jsx` | Bowlby One (headings), Anybody (numbers) and Chivo (text), bundled with `@fontsource` so the installed app works offline. |
| PWA | `vite.config.js`, `public/offline.html`, `public/icons/` | `vite-plugin-pwa` writes the manifest and the service worker. The service worker saves the app files on install, keeps the last answer of the stations, bikes, profile and history calls for offline viewing (NetworkFirst), keeps map tiles (StaleWhileRevalidate), and never saves POST, PATCH or DELETE requests. |
| Offline and install | `src/components/OfflineBanner.jsx`, `src/components/InstallButton.jsx`, `src/pwa/installPrompt.js` | The banner "You are offline. Showing saved data." shows while there is no connection. The Install app button (sidebar footer, and under the Login and Register tickets) shows when the browser says the app can be installed; the browser's offer is caught as soon as the page loads, so it is never missed. |

</details>

### Pages and User Stories

<details>
<summary><b>Open the list: 14 pages, their routes and their stories</b></summary>

| Page | Route | API calls | Access | Story |
|---|---|---|:-:|:-:|
| Register | `/register` | `POST /api/auth/register` | public | US-001 |
| Login | `/login` | `POST /api/auth/login` | public | US-003 |
| Stations | `/stations` | `GET /api/stations` | rider | US-004, US-012 |
| Bikes | `/bikes` | `GET /api/bikes` | rider | US-005 |
| Unlock (QR) | `/unlock/:bikeId` | `GET /api/bikes/scan/:qrCode`, `POST /api/bikes/:id/unlock` | rider | US-006, US-007 |
| Active ride | `/ride` | `GET /api/bikes/:id/location`, `POST /api/rentals/:id/end` | rider | US-008, US-011 |
| History | `/history` | `GET /api/rentals/history` | rider | US-021 |
| Profile and stats | `/profile` | `GET` and `PATCH /api/users/me`, `GET /api/users/me/stats` | rider | US-021 |
| Report damage | `/report` | `POST /api/reports` | rider | US-018 |
| Admin: stations | `/admin/stations` | `GET` and `POST /api/stations` | admin | US-022, US-025 |
| Admin: bikes | `/admin/bikes` | `POST /api/bikes`, `PATCH /api/bikes/:id/status` | admin | US-023, US-026 |
| Admin: reports | `/admin/reports` | `GET /api/reports` | admin | US-027 |
| Admin: statistics | `/admin/stats` | `GET /api/admin/stats` | admin | US-025, US-026 |
| Offline page | `/offline.html` | none | public | |

</details>

### Install and Offline (PWA)

The service worker only runs in a build, not in `npm run dev`:

1. Inside `frontend`, run `npm run build`, then `npm run preview`, and open `http://localhost:4173`.
2. In Chrome DevTools, open **Application**: **Manifest** shows the name, icons and "installable"; **Service workers** shows `sw.js` as activated.
3. Open the stations page once, then tick **Offline** in DevTools (Network tab) and reload. The app and the saved stations still show, with the offline banner. Unlocking says that it needs the internet.

| Feature | Online | Offline |
|---|:-:|:-:|
| Open the app | yes | yes (saved app files) |
| Stations, bikes, profile, history | yes | last saved copy |
| Login, register | yes | no |
| Unlock, end ride, report, admin changes | yes | no (never cached) |

### Deployment

The app is deployed with HTTPS on free plans that need no credit card: the PostgreSQL database on [Neon](https://neon.tech), and the API and the React app on [Vercel](https://vercel.com), as two projects made from this one repository.

1. **Database (Neon).** Create a project (region: Frankfurt). Copy its connection address, and fill it once from your laptop: in the repository folder run `set "DATABASE_URL=<the address>" && npm run db:setup` (Command Prompt). It runs `schema/01` to `07` and refuses to run twice. The address can be pasted as Neon gives it (`src/config/connection.js` turns on the encrypted connection Neon needs).
2. **API (Vercel project 1).** Import this repository, Root Directory `./`, Framework Preset **Other**. Environment variables: `DATABASE_URL` (the Neon address), `JWT_SECRET` and `DEVICE_KEY` (long random strings), `CORS_ORIGIN` (the app's address, added after step 3). [`api/index.js`](api/index.js) hands every request to the same Express app (`src/app.js`) that `npm run dev` runs locally; [`vercel.json`](vercel.json) sends every path to it.
3. **App (Vercel project 2).** Import the same repository again, Root Directory `frontend`, Framework Preset **Vite**. Environment variable: `VITE_API_URL` = the API's address plus `/api`. [`frontend/vercel.json`](frontend/vercel.json) serves `index.html` for every page address (real files like `sw.js` and the icons are served as they are) and keeps `sw.js` from being cached, so updates arrive.
4. Put the app's address in the API's `CORS_ORIGIN` and redeploy the API, so only the app may call it.
5. Open the app's `https://` address on a phone and choose **Install app** (Android) or **Share > Add to Home Screen** (iPhone).

Every push to `main` deploys both again.

<p align="center"><img src="docs/assets/closed.webp" alt="A shop shutter with a sign: closed, mind the cat" width="100%"></p>
