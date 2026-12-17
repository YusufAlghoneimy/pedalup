<p align="center"><img src="docs/assets/overview.jfif" alt="PedalUp" width="100%"></p>

<p align="center">
  <a href="README.md"><img src="docs/assets/nav-overview-active.png" alt="Overview" width="200"></a>
  <a href="docs/milestone-1/README.md"><img src="docs/assets/nav-milestone-1.png" alt="Milestone 1" width="200"></a>
  <a href="docs/milestone-2/README.md"><img src="docs/assets/nav-milestone-2.png" alt="Milestone 2" width="200"></a>
  <a href="docs/milestone-3/README.md"><img src="docs/assets/nav-milestone-3.png" alt="Milestone 3" width="200"></a>
</p>

## Project Overview

PedalUp rents bikes to GIU students and staff. A rider signs up with a university email, picks a station on the map, scans the QR code on a bike and rides. Minutes are billed as they are used, a ride may last one hour before the higher rate starts, and the bike goes back into a free dock at any of the five stations. Admins keep the fleet running, and the operating company sets the prices.

The project is built in milestones. Each one has its own page, reachable from the buttons above.

## Milestones

<p align="center">
  <a href="docs/milestone-1/README.md"><img src="docs/images/thumbs/milestone-1.png" alt="Milestone 1 wireframes" width="45%"></a>
  &nbsp;
  <a href="docs/milestone-2/README.md"><img src="docs/images/thumbs/milestone-2.png" alt="Milestone 2 ERD" width="45%"></a>
</p>

**[Milestone 1, Requirements.](docs/milestone-1/README.md)** A structured interview with the client, requirements written by the team and checked against an AI draft, and a final backlog of 30 user stories with acceptance criteria and wireframes.

**[Milestone 2, Database design.](docs/milestone-2/README.md)** A crow's foot ERD of 19 tables and the PostgreSQL scripts that build it, with constraints, indexes and seed data. Every Must story maps to at least one table.

**[Milestone 3, Backend API.](docs/milestone-3/README.md)** A Node.js and Express API on the Milestone 2 database: registration and JWT login, stations, bikes with QR codes, unlocking a bike and ending the ride with its CO2 and calorie results, the smart lock and live GPS location, damage reports and fleet statistics. Every endpoint is tested in one Postman collection.

## System Architecture

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#ede9fe','primaryBorderColor':'#7c3aed','primaryTextColor':'#1e1033','secondaryColor':'#f5f3ff','tertiaryColor':'#faf5ff','lineColor':'#8b5cf6','clusterBkg':'#f5f3ff','clusterBorder':'#a78bfa','edgeLabelBackground':'#f5f3ff','actorBkg':'#7c3aed','actorBorder':'#5b21b6','actorTextColor':'#ffffff','actorLineColor':'#a78bfa','signalColor':'#8b5cf6','signalTextColor':'#8b5cf6','labelBoxBkgColor':'#7c3aed','labelTextColor':'#ffffff','noteBkgColor':'#ede9fe','noteBorderColor':'#7c3aed','noteTextColor':'#1e1033','sequenceNumberColor':'#ffffff'}}}%%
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
    classDef client fill:#7c3aed,stroke:#5b21b6,color:#ffffff,stroke-width:2px,font-weight:600;
```

Riders and admins log in and send a token with every request. The lock and the GPS unit on each bike have no login, so they identify themselves with a shared device key. All three reach the same API, which is the only part of the system allowed to touch the database.

## Team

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

## Repository Structure

```text
pedalup/
├── README.md                  this page
├── docs/
│   ├── milestone-1/           requirements and user stories
│   ├── milestone-2/           ERD and database design
│   ├── milestone-3/           backend API
│   ├── images/                screenshots, diagrams, wireframes
│   ├── assets/                banner and buttons for these pages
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

## Backend

### How to Run

1. **Database.** Create an empty PostgreSQL database named `smart_bike_rental` in pgAdmin and run the scripts in [`schema/`](schema) in order, `01` to `05`. The last script adds the test admin `admin@giu-uni.de` with the password `Admin12345`.
2. **Install.** Run `npm install` in the repository folder.
3. **Configure.** Copy `.env.example` to `.env` and put your PostgreSQL password into `DATABASE_URL`.
4. **Start.** Run `npm run dev`. The terminal prints `Database connected successfully.` and `Server listening on port 3000`, and `http://localhost:3000/api/health` answers.

### Postman

**[Open the collection in Postman](https://www.postman.com/yusuf-alghoneimy-7917892/workspace/pedalup-smart-bike-rental-api/collection/60199088-614de3f1-a5b3-4682-989c-0f0925810a88?action=share&creator=60199088)**, or use the export in [`postman/pedalup.postman_collection.json`](postman/pedalup.postman_collection.json): import it in Postman and run it with the Collection Runner while the API is running: 60 requests in six folders, one per API group, with 91 assertions that all pass. The [Milestone 3 page](docs/milestone-3/README.md#testing-the-api) explains the folders.

### Endpoints and User Stories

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

## Frontend

The rider app and the admin dashboard are one React app, built with Vite, in [`frontend/`](frontend). It talks to the API above through one Axios client that sends the login token with every request.

### How to Run

1. **Start the API.** Follow the Backend steps above and keep `npm run dev` running.
2. **Install.** Open a second terminal, go into `frontend` and run `npm install`.
3. **Configure.** Copy `frontend/.env.example` to `frontend/.env`. It points the app at `http://localhost:3000/api`.
4. **Start.** Run `npm run dev` inside `frontend` and open `http://localhost:5173`. Log in with the test admin `admin@giu-uni.de` / `Admin12345`, or register a rider.

**Deployed app:** link added after deployment.

### How the App Is Organised

| Part | File | What it does |
|---|---|---|
| API client | `src/api/client.js` | One Axios instance with the API address from `.env`. Adds `Authorization: Bearer <token>` to every request, and on a 401 clears the token and opens the login page. |
| Login state | `src/context/AuthContext.jsx` | Keeps the logged-in user (id and role from the token, plus the e-mail for the sidebar) with `login()` and `logout()`. An expired token counts as logged out. |
| Route guard | `src/components/ProtectedRoute.jsx` | Without a login it opens the login page. A rider who opens an admin page is sent to the stations page. |
| App shell | `src/components/Sidebar.jsx`, `src/styles/layout.css` | The red sidebar with the pages of the user's role, the user's e-mail and Log out. On phones it becomes a top bar with a Menu button. |
| Campus map | `src/components/map/` | One 3D map of the real GIU campus for every page that needs one (MapLibre with free OpenFreeMap tiles, no API key). Station pins show free bikes and bike pins show each loose bike's status. `MapBar` is the dark bar above a map. |
| Live data | `src/hooks/usePolling.js` | Loads data, then loads it again every 30 seconds while the page is open, so the map and the lists stay current. |
| Design tokens | `src/styles/tokens.css` | Every colour, font, border, shadow and size in one file, used by all pages. |
| Fonts | `src/main.jsx` | Bowlby One (headings), Anybody (numbers) and Chivo (text), bundled with `@fontsource` so the installed app works offline. |

### Pages and User Stories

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
