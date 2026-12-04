<div align="center">

# $\Large\textsf{\textbf{Backend}}\ {\color{#8b5cf6}\textsf{\textbf{API}}}$

</div>

<p align="center">
  <a href="../../README.md"><img src="../../docs/assets/nav-overview.png" alt="Overview" width="200"></a>
  <a href="../../docs/milestone-1/README.md"><img src="../../docs/assets/nav-milestone-1.png" alt="Milestone 1" width="200"></a>
  <a href="../../docs/milestone-2/README.md"><img src="../../docs/assets/nav-milestone-2.png" alt="Milestone 2" width="200"></a>
  <a href="../../docs/milestone-3/README.md"><img src="../../docs/assets/nav-milestone-3-active.png" alt="Milestone 3" width="200"></a>
</p>

## Overview

A REST API in Node.js and Express that sits between the PedalUp apps and the Milestone 2 database. It registers riders, logs people in, manages stations and bikes, unlocks a bike from its QR code, closes the ride and records its environmental impact. The work is split into eight tasks, each delivered on its own branch and merged through a reviewed pull request.

## Progress

| Task | Scope | Owner | Status |
|:-:|---|---|:-:|
| 1 | Project setup and database | Omar Khalaf | Complete |
| 2 | Registration, login and access control | Ahmed Mohamed | Complete |
| 3 | Rider profile and personal statistics | Omar Khashaba | Complete |
| 4 | | | |
| 5 | | | |
| 6 | Unlocking a bike and starting a trip | Ziad Bahaa | Complete |
| 7 | Ride completion and history | Yusuf Osama | Complete |
| 8 | Device endpoints and live location | Yusuf Osama | In progress |

## Request Lifecycle

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#ede9fe','primaryBorderColor':'#7c3aed','primaryTextColor':'#1e1033','secondaryColor':'#f5f3ff','tertiaryColor':'#faf5ff','lineColor':'#8b5cf6','clusterBkg':'#f5f3ff','clusterBorder':'#a78bfa','edgeLabelBackground':'#f5f3ff'}}}%%
flowchart LR
    REQ(["Request"]):::edge --> RT["Route"] --> MW["Middleware"] --> CT["Controller"] --> SV["Service"] --> DB[("PostgreSQL")]
    MW -. "401 or 403" .-> ERR["Error handler"]:::err
    SV -. "HttpError" .-> ERR
    classDef default stroke-width:2px,font-weight:600;
    classDef edge fill:#7c3aed,stroke:#5b21b6,color:#ffffff,stroke-width:2px,font-weight:600;
    classDef err fill:#fdf2f8,stroke:#be185d,color:#831843,stroke-width:2px,font-weight:600;
```

Every request passes the same four layers, and each layer has one job.

1. **Route.** Maps a URL and a method to a controller, and lists the checks the request must pass.
2. **Middleware.** `authenticate` verifies the login token and `authorize` verifies the role.
3. **Controller.** Reads the request, calls one service function and sends the answer. It never writes SQL.
4. **Service.** Holds the business rules and the SQL, and uses a transaction whenever several rows must change together.

Anything that goes wrong ends up in one error handler, so every failure comes back in the same JSON shape with the right status code.

---

## Task 1 &nbsp;·&nbsp; Project Setup and Database

<sub>Omar Khalaf</sub>

The foundation every other task builds on: the Express server, the database connection, the shared error handling and the folder structure.

```text
src/
├── server.js               starts the API once the database answers
├── app.js                  Express setup, JSON parsing, routes, 404 and error handler
├── config/db.js            PostgreSQL connection pool
├── middleware/
│   └── errorHandler.js     one JSON error format for the whole API
├── routes/index.js         mounts every module under /api
├── controllers/            one file per module
├── services/               one file per module
└── utils/httpError.js      error carrying an HTTP status code
```

The server checks the database before it starts listening, so a wrong password or a stopped PostgreSQL service stops the API with a clear message instead of failing on the first request. `GET /api/health` answers once everything is running.

The error handler gives every failure the same shape, `{ "success": false, "error": "..." }`, and turns database errors that are the client's fault into the right codes: a duplicate value becomes `409`, and a missing reference, a broken rule or a malformed number becomes `400`. Unexpected errors are logged on the server and answered with a plain `500`, without leaking internal details.

### Database Changes

The Milestone 2 schema already stores bike coordinates, QR codes and every time as `TIMESTAMPTZ`. [`04_milestone3_changes.sql`](../../schema/04_milestone3_changes.sql) adds the six columns the API still needed, without changing or removing anything already there.

1. `bikes.lock_state` tells the smart lock whether to open.
2. `riders.full_name` and `riders.phone` hold the profile details.
3. `sessions.distance_km`, `co2_saved_g` and `calories_burned` store the result of every ride.

### Installation and Setup

1. **Create the database.** Make an empty database called `smart_bike_rental` and run the scripts in [`schema/`](../../schema) in order: `01`, `02`, `03`, then `04`.
2. **Configure.** Copy `.env.example` to `.env` and put your PostgreSQL password into `DATABASE_URL`.
3. **Start the API.** Run `npm install`, then `npm run dev`. The terminal prints `Server listening on port 3000`.

> [!IMPORTANT]
> `.env` holds the database password and the token secret. It is listed in `.gitignore` and is never committed.

---

## Task 2 &nbsp;·&nbsp; Registration, Login and Access Control

<sub>Ahmed Mohamed</sub>

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#ede9fe','primaryBorderColor':'#7c3aed','primaryTextColor':'#1e1033','lineColor':'#8b5cf6','edgeLabelBackground':'#f5f3ff'}}}%%
flowchart LR
    T(["Request with token"]):::edge --> A{"authenticate"}
    A -- "no token or expired" --> E1["401"]:::err
    A -- "valid" --> Z{"authorize"}
    Z -- "wrong role" --> E2["403"]:::err
    Z -- "allowed" --> C["Controller"]:::ok
    classDef default stroke-width:2px,font-weight:600;
    classDef edge fill:#7c3aed,stroke:#5b21b6,color:#ffffff,stroke-width:2px,font-weight:600;
    classDef err fill:#fdf2f8,stroke:#be185d,color:#831843,stroke-width:2px,font-weight:600;
    classDef ok fill:#ecfdf5,stroke:#059669,color:#064e3b,stroke-width:2px,font-weight:600;
```

**Registration.** `POST /api/auth/register` creates a rider account. Only a GIU address ending in `giu-uni.de` is accepted, the password needs at least eight characters, and it is stored as a bcrypt hash, never as text. Every rider receives a personal referral code. Registering the same email twice is refused with `409`.

**Login.** `POST /api/auth/login` serves admins and riders with the same request and returns a signed JWT valid for one day, carrying the user's id and role. A wrong email and a wrong password give the same message, so nobody can find out which accounts exist. After five wrong passwords in a row, a rider account is locked for fifteen minutes.

**Access control.** `middleware/auth.js` provides two checks that every protected route lists. `authenticate` answers *who are you* by verifying the token, and `authorize` answers *are you allowed* by comparing the role with the roles the route accepts.

| Check | Result |
|---|:-:|
| New rider with a GIU email | `201` |
| Same email again | `409` |
| Email outside `giu-uni.de` | `400` |
| Empty request body | `400` |
| Rider and admin login | `200` with a token |
| Wrong password | `401` |
| Sixth wrong password in a row | `403` locked |
| Protected route without a token | `401` |
| Rider on an admin route | `403` |

The middleware was written with GitHub Copilot. The screenshots of the suggestion and the chat are kept in [`docs/copilot/`](../copilot).

---

## Task 3 &nbsp;·&nbsp; Rider Profile and Personal Statistics

<sub>Omar Khashaba</sub>

Three endpoints under `/api/users/me` let a logged-in user read their profile, edit it and see what their rides have added up to. The `me` in the path is deliberate: the user is taken from the login token, never from the URL, so nobody can open another person's profile by changing a number.

<p align="center">
  <img src="../images/m3/task3-get-profile-200.png" alt="GET /users/me returns the rider's profile" width="32%">
  <img src="../images/m3/task3-patch-profile-200.png" alt="PATCH /users/me with a JSON body" width="32%">
  <img src="../images/m3/task3-stats-200.png" alt="GET /users/me/stats returns the rider's totals" width="32%">
</p>

**Profile.** `GET /api/users/me` works for every role. The role inside the token decides which table is read, because admin number 1 and rider number 1 are different people stored in different tables. A rider sees their GIU email, name, phone, verification status and referral code. The password hash is never returned.

**Editing.** `PATCH /api/users/me` changes only what the request contains, so sending just a phone number leaves the name as it was. Only `name` and `phone` are accepted. Every other field, such as the email, is ignored, so a rider cannot change their login through this endpoint. Each value must be text that fits its database column, at most 100 characters for the name and 20 for the phone.

**Statistics.** `GET /api/users/me/stats` adds up the rider's completed rides into total kilometres, kilograms of CO2 saved and calories burned. It sums the values that ending a ride already stored (Task 7) rather than recalculating them, so the totals always agree with the ride history.

| Check | Result |
|---|:-:|
| Rider reads their own profile | `200` |
| Admin reads their own profile | `200`, from the admins table |
| Rider updates name and phone | `200` with the updated profile |
| Request without any accepted field | `400` |
| Phone that is not text, or too long | `400` |
| Admin edits a profile or reads statistics | `403` |
| Statistics before the first ride | `200`, all totals `0` |
| Any request without a token | `401` |

## Task 4

## Task 5

## Task 6 &nbsp;·&nbsp; Unlocking a Bike and Starting a Trip

<sub>Ziad Bahaa</sub>

The rider scans the QR code on a docked bike, and `POST /api/bikes/:id/unlock` checks the code, opens the smart lock and starts the ride. It is the opening half of every trip, and ending a ride (Task 7) closes it.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#ede9fe','primaryBorderColor':'#7c3aed','primaryTextColor':'#1e1033','lineColor':'#8b5cf6','actorBkg':'#7c3aed','actorBorder':'#5b21b6','actorTextColor':'#ffffff','actorLineColor':'#a78bfa','signalColor':'#8b5cf6','signalTextColor':'#8b5cf6','labelBoxBkgColor':'#7c3aed','labelTextColor':'#ffffff','noteBkgColor':'#ede9fe','noteBorderColor':'#7c3aed','noteTextColor':'#1e1033','sequenceNumberColor':'#ffffff'}}}%%
sequenceDiagram
    autonumber
    actor Rider
    participant API as Express API
    participant DB as PostgreSQL
    Rider->>API: POST /bikes/:id/unlock with token and QR code
    Note over API: authenticate, authorize rider
    API->>DB: BEGIN and lock the bike row (FOR UPDATE)
    API->>DB: check the QR code and that the bike is available
    API->>DB: check the rider is not blocked and has no active ride
    API->>DB: bike in use and unlocked, dock freed
    API->>DB: insert the new ride with the current price rule
    API->>DB: COMMIT
    API-->>Rider: 201 Created with the ride and the unlock command
```

The whole unlock is one database transaction. `FOR UPDATE` locks the bike's row until the transaction ends, so when two riders scan the same bike at the same moment, one gets the bike and the other is told it is already in use. If any check fails, nothing is saved and the bike stays locked in its dock.

### Unlocking a Bike

<p align="center"><img src="../images/m3/task6-unlock-201.png" alt="Unlocking bike 2 returns 201 with the new active ride" width="80%"></p>

A valid unlock returns `201 Created` with the new ride, now `active`, its start station and the price rule in effect, together with the `UNLOCK` command for the smart lock. In pgAdmin the bike changes to `in_use` and `UNLOCKED`, its dock becomes free, and the station gains one free dock for other riders to return bikes to.

### Request Validation

<p align="center">
  <img src="../images/m3/task6-fake-qr-400.png" alt="A fake QR code is refused with 400" width="49%">
  <img src="../images/m3/task6-no-token-401.png" alt="Unlocking without a token is refused with 401" width="49%">
</p>
<p align="center"><img src="../images/m3/task6-second-unlock-409.png" alt="Unlocking a bike that is already in use is refused with 409" width="49%"></p>

| Situation | Result |
|---|:-:|
| Valid QR code on an available bike | `201` |
| No QR code in the request | `400` |
| QR code that does not belong to the bike | `400` |
| Bike id that is not a number | `400` |
| No token, or an admin token | `401` or `403` |
| Rider who is currently blocked | `403` |
| Bike that does not exist | `404` |
| Bike already in use, in maintenance or out of service | `409` |
| Rider who already has an active ride | `409` |

The **Bikes** folder of the [Postman collection](../../postman/pedalup.postman_collection.json) covers a fake QR code, a valid unlock, an unlock without a token and a second unlock of the same bike.

---

## Task 7 &nbsp;·&nbsp; Ride Completion and History

<sub>Yusuf Osama</sub>

Ending a ride is the mirror of unlocking a bike. The rider docks the bike at a station, and the API closes the ride, parks and locks the bike, and records how far the rider went, how much CO2 they saved compared with a car and how many calories they burned.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#ede9fe','primaryBorderColor':'#7c3aed','primaryTextColor':'#1e1033','lineColor':'#8b5cf6','actorBkg':'#7c3aed','actorBorder':'#5b21b6','actorTextColor':'#ffffff','actorLineColor':'#a78bfa','signalColor':'#8b5cf6','signalTextColor':'#8b5cf6','labelBoxBkgColor':'#7c3aed','labelTextColor':'#ffffff','noteBkgColor':'#ede9fe','noteBorderColor':'#7c3aed','noteTextColor':'#1e1033','sequenceNumberColor':'#ffffff'}}}%%
sequenceDiagram
    autonumber
    actor Rider
    participant API as Express API
    participant DB as PostgreSQL
    Rider->>API: POST /rentals/:id/end with token and end station
    Note over API: authenticate, authorize rider
    API->>DB: BEGIN and lock the ride row
    API->>DB: check the ride is the rider's own and still active
    API->>DB: find a free dock at the end station
    API->>DB: close the ride with distance, CO2 and calories
    API->>DB: bike available, locked and parked in the dock
    API->>DB: COMMIT
    API-->>Rider: 200 OK with the ride and the lock command
```

The whole operation is one database transaction. If any step fails, for example because the station has no free dock, nothing is saved and the ride stays open, so the bike is never left half returned.

### Ending a Ride

<p align="center"><img src="../images/m3/task7-end-ride-200.png" alt="Ending a ride returns 200 with the completed ride, distance, CO2 saved and calories" width="80%"></p>

The rider sends the station where the bike was docked. The response holds the completed ride with its start and end stations, its times and its results, together with the `LOCK` command for the smart lock.

<p align="center"><img src="../images/m3/task7-pgadmin-bike-docked.png" alt="pgAdmin shows bike 9 available, locked and parked in dock 7" width="80%"></p>

pgAdmin confirms the other half of the transaction: bike 9 is `available` again, its lock is `LOCKED`, and it is parked in dock 7 at the end station.

### Sustainability Calculation

`utils/sustainability.js` turns a ride into three numbers. The distance is the bike's GPS distance when the app sends one, and otherwise the straight line between the start and end stations, measured on the Earth's surface with the Haversine formula:

$$d = 2R \arcsin\sqrt{\sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1 \cos\varphi_2 \sin^2\frac{\Delta\lambda}{2}}, \qquad R = 6371\ \text{km}$$

The impact then follows from two published averages, kept as named constants so they are easy to adjust:

$$\text{CO}_2\ \text{saved} = d \times 120\ \text{g/km} \qquad\qquad \text{calories} = d \times 30\ \text{kcal/km}$$

The first is what an average car emits per kilometre, which the rider avoided by cycling, and the second is what casual cycling burns. In the ride above, about 0.44 km saved 53.36 g of CO2 and burned 13.34 kcal. Each value is calculated from the exact distance and rounded to two decimals.

### Request Validation

<p align="center">
  <img src="../images/m3/task7-missing-station-400.png" alt="Ending a ride without a station is refused with 400" width="49%">
  <img src="../images/m3/task7-end-ride-again-409.png" alt="Ending the same ride twice is refused with 409" width="49%">
</p>

A request without an end station is refused with `400`, and ending a ride that is already closed is refused with `409`.

| Situation | Result |
|---|:-:|
| No end station in the request | `400` |
| Ride id that is not a number | `400` |
| Ride that belongs to another rider | `404` |
| End station that does not exist | `404` |
| Ride already ended | `409` |
| End station with no free dock | `409`, the rider is sent elsewhere |
| No token, or an admin token | `401` or `403` |

A rider asking to end someone else's ride gets `404` rather than `403`, so the API never confirms that another rider's ride exists.

### Ride History

<p align="center"><img src="../images/m3/task7-ride-history-200.png" alt="Ride history returns the rider's rides with stations, times and results" width="80%"></p>

`GET /api/rentals/history` returns the rider's own rides, newest first, with the station names, the duration in minutes and the results of each ride. Rides recorded before this milestone show `null` for the three results, because those columns did not exist yet.

<details>
<summary><b>Source Code</b></summary>
<br>

`src/routes/rentals.routes.js`

```js
router.post('/:id/end', authenticate, authorize('rider'), ctrl.end);         // return bike, lock, CO2 + kcal
router.get('/history', authenticate, authorize('rider'), ctrl.history);      // my past rides
```

`src/controllers/rentals.controller.js`

```js
async function end(req, res) {
  const result = await rentalService.endRide(Number(req.params.id), req.user.id, req.body);
  res.json(result);
}

async function history(req, res) {
  res.json(await rentalService.history(req.user.id));
}
```

`src/utils/sustainability.js`

```js
const CO2_G_PER_KM = 120;      // grams of CO2 an average car emits per km (saved by cycling instead)
const KCAL_PER_KM = 30;        // calories burned per km of casual cycling

function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function rideImpact(km) {
  const round = (x) => Math.round(x * 100) / 100;
  return {
    distance_km: round(km),
    co2_saved_g: round(km * CO2_G_PER_KM),
    calories_burned: round(km * KCAL_PER_KM),
  };
}
```

The transaction itself is in [`src/services/rentals.service.js`](../../src/services/rentals.service.js).

</details>

### Testing

The **Rentals** folder of the [Postman collection](../../postman/pedalup.postman_collection.json) holds four requests that run in order against one ride: ending it without a station, ending it, ending it again, and reading the history. Together they make seven assertions, and all seven pass.

---

## Task 8

---

## Endpoints and User Stories

| Method | Endpoint | Access | Purpose | Story | Status |
|:-:|---|:-:|---|:-:|:-:|
| `GET` | `/api/health` | public | Server and database check | | Implemented |
| `POST` | `/api/auth/register` | public | Create a rider account with a GIU email | US-001 | Implemented |
| `POST` | `/api/auth/login` | public | Log in and receive a token | US-003 | Implemented |
| `GET` | `/api/users/me` | token | Own profile | US-021 | Implemented |
| `PATCH` | `/api/users/me` | rider | Update name and phone | US-021 | Implemented |
| `GET` | `/api/users/me/stats` | rider | Distance, CO2 saved and calories | US-021 | Implemented |
| `GET` | `/api/stations` | token | Stations with free bikes and docks | US-004 | Planned |
| `POST` | `/api/stations` | admin | Add a station and its docks | US-022 | Planned |
| `GET` | `/api/bikes` | token | List and filter bikes | US-005 | Planned |
| `POST` | `/api/bikes` | admin | Register a bike and its QR code | US-023 | Planned |
| `PATCH` | `/api/bikes/:id/status` | admin | Maintenance or available | US-023 | Planned |
| `POST` | `/api/bikes/:id/unlock` | rider | Scan, unlock and start the ride | US-006 | Implemented |
| `GET` | `/api/bikes/:id/lock-status` | device | Lock asks whether to open | US-006 | Planned |
| `POST` | `/api/bikes/:id/location` | device | Bike reports its position | US-026 | Planned |
| `GET` | `/api/bikes/:id/location` | token | Last known position | US-026 | Planned |
| `POST` | `/api/rentals/:id/end` | rider | Dock, lock and close the ride | US-011 | Implemented |
| `GET` | `/api/rentals/history` | rider | Own past rides | US-021 | Implemented |
| `POST` | `/api/reports` | rider | Report a damaged bike | US-018 | Planned |
| `GET` | `/api/reports` | admin | All reports | US-027 | Planned |
| `GET` | `/api/admin/stats` | admin | Fleet summary | US-025, US-026 | Planned |

Responses use `200` and `201` for success, `400` for bad input, `401` for a missing or expired token, `403` for a role that is not allowed, `404` for something that does not exist and `409` for a conflict such as a ride already ended or a full station.

---

<p align="center">Previous: <a href="../milestone-2/README.md"><b>Milestone 2, Database design</b></a> &nbsp;&nbsp;·&nbsp;&nbsp; Back to the <a href="../../README.md"><b>Overview</b></a></p>
