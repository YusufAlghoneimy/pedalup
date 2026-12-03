<div align="center">

# $\Large\textsf{\textbf{Backend}}\ {\color{#8b5cf6}\textsf{\textbf{API}}}$

</div>

<p align="center">
  <a href="../../README.md"><img src="../../docs/assets/nav-overview.png" alt="Overview" width="200"></a>
  <a href="../../docs/milestone-1/README.md"><img src="../../docs/assets/nav-milestone-1.png" alt="Milestone 1" width="200"></a>
  <a href="../../docs/milestone-2/README.md"><img src="../../docs/assets/nav-milestone-2.png" alt="Milestone 2" width="200"></a>
  <a href="../../docs/milestone-3/README.md"><img src="../../docs/assets/nav-milestone-3-active.png" alt="Milestone 3" width="200"></a>
</p>

## Status

The project setup is complete: the Express server, the database connection, the error handling and the folder structure are in place, and `GET /api/health` answers. The modules below are being added one pull request at a time, and this page will be completed when the milestone is done.

## Project Setup

```text
src/
├── server.js               starts the API once the database answers
├── app.js                  Express setup, JSON parsing, routes, 404 and error handler
├── config/db.js            PostgreSQL connection pool
├── middleware/
│   └── errorHandler.js     one JSON error format for the whole API
├── routes/index.js         mounts every module under /api
└── utils/httpError.js      error carrying an HTTP status code
```

Copy `.env.example` to `.env`, add your PostgreSQL password, then run `npm install` and `npm run dev`. The terminal prints `Server listening on port 3000`, and `http://localhost:3000/api/health` answers.

The schema changes this milestone needs are in [`schema/04_milestone3_changes.sql`](../../schema/04_milestone3_changes.sql). Run it after scripts 01 to 03.

## Endpoints and User Stories

| Method | Endpoint | Access | Purpose | Story | Status |
|:-:|---|:-:|---|:-:|:-:|
| `GET` | `/api/health` | public | Server and database check | | Implemented |
| `POST` | `/api/auth/register` | public | Create a rider account with a GIU email | US-001 | Planned |
| `POST` | `/api/auth/login` | public | Log in and receive a token | US-003 | Planned |
| `GET` | `/api/users/me` | token | Own profile | US-021 | Planned |
| `PATCH` | `/api/users/me` | rider | Update name and phone | US-021 | Planned |
| `GET` | `/api/users/me/stats` | rider | Distance, CO2 saved and calories | US-021 | Planned |
| `GET` | `/api/stations` | token | Stations with free bikes and docks | US-004 | Planned |
| `POST` | `/api/stations` | admin | Add a station and its docks | US-022 | Planned |
| `GET` | `/api/bikes` | token | List and filter bikes | US-005 | Planned |
| `POST` | `/api/bikes` | admin | Register a bike and its QR code | US-023 | Planned |
| `PATCH` | `/api/bikes/:id/status` | admin | Maintenance or available | US-023 | Planned |
| `POST` | `/api/bikes/:id/unlock` | rider | Scan, unlock and start the ride | US-006 | Planned |
| `GET` | `/api/bikes/:id/lock-status` | device | Lock asks whether to open | US-006 | Planned |
| `POST` | `/api/bikes/:id/location` | device | Bike reports its position | US-026 | Planned |
| `GET` | `/api/bikes/:id/location` | token | Last known position | US-026 | Planned |
| `POST` | `/api/rentals/:id/end` | rider | Dock, lock and close the ride | US-011 | Planned |
| `GET` | `/api/rentals/history` | rider | Own past rides | US-021 | Planned |
| `POST` | `/api/reports` | rider | Report a damaged bike | US-018 | Planned |
| `GET` | `/api/reports` | admin | All reports | US-027 | Planned |
| `GET` | `/api/admin/stats` | admin | Fleet summary | US-025, US-026 | Planned |

---

<p align="center">Previous: <a href="../milestone-2/README.md"><b>Milestone 2, Database design</b></a> &nbsp;&nbsp;·&nbsp;&nbsp; Back to the <a href="../../README.md"><b>Overview</b></a></p>
