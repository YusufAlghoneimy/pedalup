<h3><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/head-api-night.webp"><img src="../assets/head-api.webp" alt="Backend API" width="100%"></picture></h3>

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
| 4 | Stations, damage reports and fleet statistics | Yusuf Sherif | Complete |
| 5 | Bike management and QR codes | Aley Shaheer | Complete |
| 6 | Unlocking a bike and starting a trip | Ziad Bahaa | Complete |
| 7 | Ride completion and history | Yusuf Osama | Complete |
| 8 | Device endpoints and live location | Yahia Amr | Complete |

## Request Lifecycle

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#fff8e8','primaryBorderColor':'#1f140c','primaryTextColor':'#1f140c','secondaryColor':'#f5d98b','tertiaryColor':'#f6ebd3','lineColor':'#a71d18','clusterBkg':'#f5d98b','clusterBorder':'#1f140c','titleColor':'#1f140c','edgeLabelBackground':'#f6ebd3','actorBkg':'#a71d18','actorBorder':'#1f140c','actorTextColor':'#f6ebd3','actorLineColor':'#a71d18','signalColor':'#a71d18','signalTextColor':'#a71d18','noteBkgColor':'#f5d98b','noteBorderColor':'#1f140c','noteTextColor':'#1f140c','labelBoxBkgColor':'#e9ac1c','labelBoxBorderColor':'#1f140c','labelTextColor':'#1f140c','loopTextColor':'#a71d18','activationBkgColor':'#e9ac1c','activationBorderColor':'#1f140c'}}}%%
flowchart LR
    REQ(["Request"]):::edge --> RT["Route"] --> MW["Middleware"] --> CT["Controller"] --> SV["Service"] --> DB[("PostgreSQL")]
    MW -->|"401 or 403"| ERR["Error handler"]:::err
    SV -->|"HttpError"| ERR
    classDef default stroke-width:2px,font-weight:600;
    classDef edge fill:#a71d18,stroke:#1f140c,color:#f6ebd3,stroke-width:2px,font-weight:600;
    classDef err fill:#f2c9c2,stroke:#a71d18,color:#1f140c,stroke-width:2px,font-weight:600;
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

1. **Create the database.** Make an empty database called `smart_bike_rental` and run the scripts in [`schema/`](../../schema) in order: `01`, `02`, `03`, `04`, then `05`. The last one adds the test admin `admin@giu-uni.de` with the password `Admin12345`, because the seed data only holds placeholder passwords.
2. **Configure.** Copy `.env.example` to `.env` and put your PostgreSQL password into `DATABASE_URL`.
3. **Start the API.** Run `npm install`, then `npm run dev`. The terminal prints `Server listening on port 3000`.

> [!IMPORTANT]
> `.env` holds the database password and the token secret. It is listed in `.gitignore` and is never committed.

---

## Task 2 &nbsp;·&nbsp; Registration, Login and Access Control

<sub>Ahmed Mohamed</sub>

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#fff8e8','primaryBorderColor':'#1f140c','primaryTextColor':'#1f140c','secondaryColor':'#f5d98b','tertiaryColor':'#f6ebd3','lineColor':'#a71d18','clusterBkg':'#f5d98b','clusterBorder':'#1f140c','titleColor':'#1f140c','edgeLabelBackground':'#f6ebd3','actorBkg':'#a71d18','actorBorder':'#1f140c','actorTextColor':'#f6ebd3','actorLineColor':'#a71d18','signalColor':'#a71d18','signalTextColor':'#a71d18','noteBkgColor':'#f5d98b','noteBorderColor':'#1f140c','noteTextColor':'#1f140c','labelBoxBkgColor':'#e9ac1c','labelBoxBorderColor':'#1f140c','labelTextColor':'#1f140c','loopTextColor':'#a71d18','activationBkgColor':'#e9ac1c','activationBorderColor':'#1f140c'}}}%%
flowchart LR
    T(["Request with token"]):::edge --> A{"authenticate"}
    A -- "no token or expired" --> E1["401"]:::err
    A -- "valid" --> Z{"authorize"}
    Z -- "wrong role" --> E2["403"]:::err
    Z -- "allowed" --> C["Controller"]:::ok
    classDef default stroke-width:2px,font-weight:600;
    classDef edge fill:#a71d18,stroke:#1f140c,color:#f6ebd3,stroke-width:2px,font-weight:600;
    classDef err fill:#f2c9c2,stroke:#a71d18,color:#1f140c,stroke-width:2px,font-weight:600;
    classDef ok fill:#e9ac1c,stroke:#1f140c,color:#1f140c,stroke-width:2px,font-weight:600;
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

## Task 4 &nbsp;·&nbsp; Stations, Damage Reports and Fleet Statistics

<sub>Yusuf Sherif</sub>

Five endpoints that give riders the map of where to find a bike, let them report a damaged one, and give admins the overview they need to run the fleet.

### Stations

<p align="center"><img src="../images/m3/task4-get-stations-200.png" alt="GET /stations lists every station with its free bikes and free docks" width="80%"></p>

`GET /api/stations` lists every station for any logged-in user. Next to its location and its number of docks, each station shows `docks_available`, the empty docks a rider can return a bike to, and `free_bikes`, the bikes ready to unlock right now. Free bikes are counted live from the bikes parked in the station's docks, so the number is always current.

<p align="center">
  <img src="../images/m3/task4-create-station-201.png" alt="An admin creates a station and gets 201" width="49%">
  <img src="../images/m3/task4-create-station-rider-403.png" alt="A rider trying to create a station is refused with 403" width="49%">
</p>

`POST /api/stations` lets an admin add a station. The station and all of its docks are created in one transaction, so a station never exists without its docks. The request is checked before anything is saved: the name is required and must be unique, the type must be `campus` or `hub`, the coordinates must be real latitude and longitude values, and there must be at least one dock. A rider who tries is refused with `403`.

### Damage Reports

<p align="center">
  <img src="../images/m3/task4-create-report-201.png" alt="A report is created with its reference number" width="49%">
  <img src="../images/m3/task4-report-missing-bike-400.png" alt="A report without a bike or station is refused with 400" width="49%">
</p>

`POST /api/reports` records a damaged bike or station. A rider always reports as themselves, because the rider is taken from the login token and any `rider_id` in the request is ignored. An admin can also file a report on behalf of a rider by naming the rider. Every report receives a reference number such as `CMP-0005`, needs a description, and must point to a bike or a station.

<p align="center"><img src="../images/m3/task4-get-reports-200.png" alt="GET /reports lists every report with the rider, bike and station" width="80%"></p>

`GET /api/reports` gives admins every report, newest first, with the rider's email, the bike's QR code and the station's name already filled in. Adding `?status=open` shows only the reports that still need attention.

### Fleet Statistics

<p align="center"><img src="../images/m3/task4-admin-stats-200.png" alt="GET /admin/stats returns the fleet summary" width="80%"></p>

`GET /api/admin/stats` summarises the whole system in one request: bikes by status, stations and docks, total, active and completed rides, reports by status, total revenue and the number of riders. The six counts run in parallel, so the summary stays fast as the data grows.

<p align="center">
  <img src="../images/m3/task4-admin-stats-rider-403.png" alt="A rider asking for fleet statistics is refused with 403" width="49%">
  <img src="../images/m3/task4-admin-stats-no-token-401.png" alt="Fleet statistics without a token are refused with 401" width="49%">
</p>

| Check | Result |
|---|:-:|
| Any logged-in user lists stations | `200` |
| Admin creates a station with its docks | `201` |
| Station name that already exists | `409` |
| Wrong type, coordinates or dock count | `400` |
| Rider creates a station | `403` |
| Rider reports a damaged bike | `201` |
| Admin files a report for a rider | `201` |
| Report without a bike or station, or without a description | `400` |
| Bike or station that does not exist | `400` |
| Admin lists reports, with or without a status filter | `200` |
| Unknown status filter | `400` |
| Rider lists reports or reads fleet statistics | `403` |
| Any request without a token | `401` |

## Task 5 &nbsp;·&nbsp; Bike Management and QR Codes

<sub>Aley Shaheer</sub>

The fleet side of the system: listing the bikes, adding a new bike with its own QR code, and taking a bike out of service for repairs. Adding a bike and changing its status are admin actions; listing and viewing need only a login.

### Listing Bikes

`GET /api/bikes` returns every bike with its status, its dock and station, its lock state and its last position. Three filters narrow the list and can be combined: `?status=` (for example `maintenance`), `?station_id=` and `?dock_id=`. An unknown status is refused with `400`.

```json
GET /api/bikes?status=maintenance
[
  {
    "bike_id": 7,
    "dock_id": 11,
    "qr_code": "QR-B007",
    "bike_status": "maintenance",
    "lock_state": "LOCKED",
    "station_id": 4
  }
]
```

### Adding a Bike and its QR Code

`POST /api/bikes` adds a bike to a station. The admin names either a specific `dock_id` or a `station_id`, in which case the first free dock there is used. In one transaction the bike is created as available and locked, the dock is marked occupied and the station's count of free docks drops by one. If the dock is taken, or the station has no free dock, nothing is saved and the answer is `409`.

Every new bike receives a unique code such as `PEDALUP-BIKE-80c88899-…`, stored in `bikes.qr_code`, the same column the unlock endpoint (Task 6) checks. The `qrcode` package turns that code into a PNG image, returned with the bike as `qrImage`, ready to print and stick on the frame. `GET /api/bikes/:id/qr` produces the image again at any time.

<table align="center"><tr>
<td width="62%">

```json
201 Created
{
  "bike": {
    "bike_id": 12,
    "dock_id": 10,
    "qr_code": "PEDALUP-BIKE-80c88899-83f7-42a8-ad07-364ca6fe02e4",
    "bike_status": "available",
    "lock_state": "LOCKED"
  },
  "qrImage": "data:image/png;base64,iVBORw0KGgo..."
}
```

</td>
<td width="38%" align="center"><img src="../images/m3/task5-generated-qr.png" alt="The QR code image generated for bike 12" width="220"><br><sub>The <code>qrImage</code> above, as printed</sub></td>
</tr></table>

Scanning that code in the rider app calls `GET /api/bikes/scan/:qrCode`, which tells the app which bike it is looking at before the rider unlocks it.

### Changing a Bike's Status

`PATCH /api/bikes/:id/status` sends a bike to `maintenance`, takes it `out_of_service`, or makes it `available` again. A bike in maintenance cannot be unlocked. Two rules protect riders: `in_use` can never be set by hand, because only unlocking a bike starts a ride, and a bike that is out on a ride cannot be changed until the ride has ended.

```json
409 Conflict
{ "success": false, "error": "Bike is on a ride; end the ride first" }
```

| Check | Result |
|---|:-:|
| Any logged-in user lists or views bikes | `200` |
| List with an unknown status filter | `400` |
| Admin adds a bike at a station or in a dock | `201` with the QR image |
| Neither a dock nor a station given | `400` |
| Dock taken, or no free dock at the station | `409` |
| Dock that does not exist | `404` |
| Admin sets maintenance, out of service or available | `200` |
| Status `in_use`, or an unknown status | `400` |
| Bike that is out on a ride | `409` |
| Unlocking a bike in maintenance | `409` |
| Rider adds a bike, changes a status or asks for the QR image | `403` |
| Any request without a token | `401` |

## Task 6: Unlock & Start Trip (US-006)
- Implemented `POST /api/bikes/:id/unlock` with full PostgreSQL transaction (`FOR UPDATE`, QR validation, bike availability check, active session check, bike status/lock update, and session insert).
- Tested in Postman and verified in pgAdmin:
  - Valid unlock -> `201`

<img width="1917" alt="image" src="../images/m3/task6-unlock-201.png" />

  - Fake QR -> `400`
 
<img width="1915" alt="image" src="../images/m3/task6-fake-qr-400.png" />

  - Missing token -> `401`

<img width="1917" alt="image" src="../images/m3/task6-no-token-401.png" />

 
  - Second unlock / bike in use -> `409`

<img width="1917" alt="image" src="../images/m3/task6-second-unlock-409.png" />

- Exported updated Postman collection to `postman/`.

---

## Task 7 &nbsp;·&nbsp; Ride Completion and History

<sub>Yusuf Osama</sub>

Ending a ride is the mirror of unlocking a bike. The rider docks the bike at a station, and the API closes the ride, parks and locks the bike, and records how far the rider went, how much CO2 they saved compared with a car and how many calories they burned.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#fff8e8','primaryBorderColor':'#1f140c','primaryTextColor':'#1f140c','secondaryColor':'#f5d98b','tertiaryColor':'#f6ebd3','lineColor':'#a71d18','clusterBkg':'#f5d98b','clusterBorder':'#1f140c','titleColor':'#1f140c','edgeLabelBackground':'#f6ebd3','actorBkg':'#a71d18','actorBorder':'#1f140c','actorTextColor':'#f6ebd3','actorLineColor':'#a71d18','signalColor':'#a71d18','signalTextColor':'#a71d18','noteBkgColor':'#f5d98b','noteBorderColor':'#1f140c','noteTextColor':'#1f140c','labelBoxBkgColor':'#e9ac1c','labelBoxBorderColor':'#1f140c','labelTextColor':'#1f140c','loopTextColor':'#a71d18','activationBkgColor':'#e9ac1c','activationBorderColor':'#1f140c'}}}%%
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

The **Rentals** folder of the [Postman collection](../../postman/pedalup.postman_collection.json) continues the ride that the Bikes folder unlocked. It picks another station with a free dock, ends the ride without a station, ends it properly, ends it again, reads the history and finally checks that the rider's totals equal the sum of their ride history.

---

## Task 8 &nbsp;·&nbsp; Device Endpoints and Live Location

<sub>Yahia Amr</sub>

Every bike carries two pieces of hardware that talk to the API without a person behind them: a smart lock that has to know when to open, and a GPS unit that reports where the bike is. The rider app then reads that position to show the bike on the map.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontSize':'16px','primaryColor':'#fff8e8','primaryBorderColor':'#1f140c','primaryTextColor':'#1f140c','secondaryColor':'#f5d98b','tertiaryColor':'#f6ebd3','lineColor':'#a71d18','clusterBkg':'#f5d98b','clusterBorder':'#1f140c','titleColor':'#1f140c','edgeLabelBackground':'#f6ebd3','actorBkg':'#a71d18','actorBorder':'#1f140c','actorTextColor':'#f6ebd3','actorLineColor':'#a71d18','signalColor':'#a71d18','signalTextColor':'#a71d18','noteBkgColor':'#f5d98b','noteBorderColor':'#1f140c','noteTextColor':'#1f140c','labelBoxBkgColor':'#e9ac1c','labelBoxBorderColor':'#1f140c','labelTextColor':'#1f140c','loopTextColor':'#a71d18','activationBkgColor':'#e9ac1c','activationBorderColor':'#1f140c'}}}%%
flowchart LR
    LOCK(["Smart lock"]):::edge -- "GET /lock-status<br/>x-device-key" --> API["Express API"]
    GPS(["GPS unit"]):::edge -- "POST /location<br/>x-device-key" --> API
    APP(["Rider app"]):::edge -- "GET /location<br/>login token" --> API
    API <--> DB[("bikes table<br/>lock_state, latitude,<br/>longitude, last_location_at")]
    classDef default stroke-width:2px,font-weight:600;
    classDef edge fill:#a71d18,stroke:#1f140c,color:#f6ebd3,stroke-width:2px,font-weight:600;
```

### Device Authentication

A lock or a GPS unit cannot type a password or log in, so it identifies itself with a shared secret instead. `middleware/deviceAuth.js` compares the `x-device-key` header with `DEVICE_KEY` from `.env` and lets the request through only when they match. A missing key, a wrong key, or a rider's login token in place of the key are all refused before the request reaches the database.

```json
401 Unauthorized
{ "error": "Invalid or missing device key" }
```

### Lock Status

`GET /api/bikes/:id/lock-status` is the question the lock keeps asking: should I be open? The answer carries a `command` of `"unlock"` or `"lock"` for the relay to follow, taken from the same `lock_state` column that unlocking (Task 6) and ending a ride (Task 7) change, so the lock follows the ride without any extra step.

```json
During the ride                                      After the ride ends
{                                                    {
  "bike_id": 2,                                        "bike_id": 2,
  "lock_state": "UNLOCKED",                            "lock_state": "LOCKED",
  "bike_status": "in_use",                             "bike_status": "available",
  "command": "unlock"                                  "command": "lock"
}                                                    }
```

### Reporting the Position

`POST /api/bikes/:id/location` receives the bike's coordinates, as `latitude` and `longitude` or in the brief's shorter form `lat` and `lng`. Both values must be numbers, the latitude between -90 and 90 and the longitude between -180 and 180. The position is saved together with the time it was received, and the coordinates come back as numbers rather than text.

```json
200 OK                                               400 Bad Request (latitude 95)
{                                                    {
  "bike_id": 2,                                        "success": false,
  "latitude": 30.0235,                                 "error": "latitude must be between -90 and 90"
  "longitude": 31.7392,                              }
  "last_location_at": "2026-12-05T18:49:23.023Z"
}
```

### Reading the Position

`GET /api/bikes/:id/location` is the rider app's side. Any logged-in user receives the bike's last known position, the time it was reported and whether the bike is in use, which is enough to place it on a map.

```json
{
  "bike_id": 2,
  "bike_status": "in_use",
  "latitude": 30.02355,
  "longitude": 31.73926,
  "last_location_at": "2026-12-05T18:49:29.360Z"
}
```

### GPS Simulator

Until a real GPS module is fitted, `scripts/gps-simulator.js` plays its part. It sends a new position every three seconds, each one slightly further northeast of the GIU main gate, using the same device key as real hardware. Started with a bike number, it reports every update it sends:

```text
> node scripts/gps-simulator.js 2
Starting GPS simulator for Bike #2 (Ctrl+C to stop)...
[Bike 2] Updated -> lat: 30.02325, lng: 31.73902 at 2026-12-05T18:49:23.388Z
[Bike 2] Updated -> lat: 30.0234, lng: 31.73914 at 2026-12-05T18:49:26.357Z
[Bike 2] Updated -> lat: 30.02355, lng: 31.73926 at 2026-12-05T18:49:29.360Z
```

Reading the location in Postman while the simulator runs shows the coordinates change with every update, which is exactly what a rider watching the map would see.

| Check | Result |
|---|:-:|
| Lock asks with the right device key | `200` |
| Lock reads `UNLOCKED` / `unlock` during a ride and `LOCKED` / `lock` after it | `200` |
| Device request without a key, with a wrong key, or with a login token | `401` |
| Valid position, as `latitude`/`longitude` or `lat`/`lng` | `200` |
| Position out of range, not a number, or missing | `400` |
| Bike id that is not a number | `400` |
| Bike that does not exist | `404` |
| Rider reads the position | `200` |
| Position read without a login token | `401` |

The device requests at the end of the **Bikes** folder of the [Postman collection](../../postman/pedalup.postman_collection.json) run these checks against the bike unlocked just before them, and the Rentals folder confirms that the lock reads `LOCKED` again once the ride has ended.

---

## Testing the API

**[Open the collection in Postman](https://www.postman.com/yusuf-alghoneimy-7917892/workspace/pedalup-smart-bike-rental-api/collection/60199088-614de3f1-a5b3-4682-989c-0f0925810a88?action=share&creator=60199088)**, or import the exported copy from [`postman/pedalup.postman_collection.json`](../../postman/pedalup.postman_collection.json).

The [Postman collection](../../postman/pedalup.postman_collection.json) follows one rider through the whole system in order: registering and logging in, editing the profile, finding a station, an admin adding a bike and printing its QR code, unlocking a bike, the bike's lock and GPS reporting to the API, ending the ride, reporting a damaged bike, and finally the admin's view of the fleet. Every request carries its own tests, and each step passes the values it creates, such as the login tokens and the ride id, on to the next one.

| Folder | Requests | Tasks |
|---|:-:|:-:|
| Auth | 9 | 2 |
| Users | 5 | 3 |
| Stations | 4 | 4 |
| Bikes | 26 | 5, 6, 8 |
| Rentals | 7 | 7, 8 |
| Reports & Admin | 9 | 4 |

1. Prepare the database with the scripts `01` to `05` and start the API with `npm run dev`.
2. In Postman, choose **Import** and select `postman/pedalup.postman_collection.json`.
3. Open the collection, choose **Run**, and start the run with the folders in their listed order.

There is one folder per API group, as in the brief, and the collection variables include `baseUrl`, `riderToken`, `adminToken`, `bikeId`, `qrPayload` and `deviceKey`. All 60 requests and their 91 assertions pass on a fresh database, and the collection can be run again and again on the same database, because it registers a new rider and a new station each time and returns the bike to a station with a free dock.

<p align="center"><img src="../images/m3/postman-runner-passed.png" alt="Postman Collection Runner: 91 tests, 0 errors" width="80%"></p>
<p align="center"><img src="../images/m3/newman-passed.png" alt="Newman from the terminal: 61 requests and 91 assertions, none failed" width="55%"></p>

The same collection passes in the Postman Collection Runner and from the terminal with `npx newman run postman/pedalup.postman_collection.json`.

## Endpoints and User Stories

| Method | Endpoint | Access | Purpose | Story | Status |
|:-:|---|:-:|---|:-:|:-:|
| `GET` | `/api/health` | public | Server and database check | | Implemented |
| `POST` | `/api/auth/register` | public | Create a rider account with a GIU email | US-001 | Implemented |
| `POST` | `/api/auth/login` | public | Log in and receive a token | US-003 | Implemented |
| `GET` | `/api/users/me` | token | Own profile | US-021 | Implemented |
| `PATCH` | `/api/users/me` | rider | Update name and phone | US-021 | Implemented |
| `GET` | `/api/users/me/stats` | rider | Distance, CO2 saved and calories | US-021 | Implemented |
| `GET` | `/api/stations` | token | Stations with free bikes and docks | US-004 | Implemented |
| `POST` | `/api/stations` | admin | Add a station and its docks | US-022 | Implemented |
| `GET` | `/api/bikes` | token | List and filter bikes | US-005 | Implemented |
| `POST` | `/api/bikes` | admin | Register a bike and its QR code | US-023 | Implemented |
| `PATCH` | `/api/bikes/:id/status` | admin | Maintenance or available | US-023 | Implemented |
| `GET` | `/api/bikes/:id` | token | One bike | US-005 | Implemented |
| `GET` | `/api/bikes/:id/qr` | admin | QR image to print on the bike | US-023 | Implemented |
| `GET` | `/api/bikes/scan/:qrCode` | token | Find the bike behind a scanned QR code | US-006 | Implemented |
| `POST` | `/api/bikes/:id/unlock` | rider | Scan, unlock and start the ride | US-006 | Implemented |
| `GET` | `/api/bikes/:id/lock-status` | device | Lock asks whether to open | US-006 | Implemented |
| `POST` | `/api/bikes/:id/location` | device | Bike reports its position | US-026 | Implemented |
| `GET` | `/api/bikes/:id/location` | token | Last known position | US-026 | Implemented |
| `POST` | `/api/rentals/:id/end` | rider | Dock, lock and close the ride | US-011 | Implemented |
| `GET` | `/api/rentals/history` | rider | Own past rides | US-021 | Implemented |
| `POST` | `/api/reports` | token | Report a damaged bike | US-018 | Implemented |
| `GET` | `/api/reports` | admin | All reports | US-027 | Implemented |
| `GET` | `/api/admin/stats` | admin | Fleet summary | US-025, US-026 | Implemented |

Responses use `200` and `201` for success, `400` for bad input, `401` for a missing or expired token, `403` for a role that is not allowed, `404` for something that does not exist and `409` for a conflict such as a ride already ended or a full station.

---

<p align="center">Previous: <a href="../milestone-2/README.md"><b>Milestone 2, Database design</b></a> &nbsp;&nbsp;·&nbsp;&nbsp; Back to the <a href="../../README.md"><b>Overview</b></a></p>
