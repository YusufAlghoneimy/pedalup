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

**[Milestone 3, Backend API.](docs/milestone-3/README.md)** In progress.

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
│   ├── milestone-3/           backend API, in progress
│   ├── images/                screenshots, diagrams, wireframes
│   ├── assets/                banner and buttons for these pages
│   ├── erd.png                exported ERD image
│   └── erd.drawio             editable ERD source
└── schema/                    SQL scripts, run in numeric order
```

## Getting Started

Create an empty PostgreSQL database named `smart_bike_rental` and run the scripts in [`schema/`](schema) in numeric order. The full steps are on the [Milestone 2 page](docs/milestone-2/README.md#database-setup).

## Backend API Specifications & User Story Mapping

The PedalUp backend is built with **Node.js**, **Express**, and **PostgreSQL**. Below is the mapping of implemented & planned endpoints to their respective User Stories:

| HTTP Method | Endpoint Path | Description / Purpose | User Story Mapping | Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check & server verification | System Reliability & Health Monitoring | Implemented |
| `POST` | `/api/auth/register` | Register a new rider account | As a new rider, I want to sign up to access bike rental services | Planned |
| `POST` | `/api/auth/login` | Authenticate user and issue JWT | As a registered rider, I want to log in securely to access my account | Planned |
| `GET` | `/api/bikes` | Fetch available bikes with location & lock state | As a rider, I want to locate nearby bikes and view their lock status | Planned |
| `GET` | `/api/bikes/:id` | Get detailed bike information & QR validation | As a rider, I want to view bike details and verify QR codes before unlocking | Planned |
| `POST` | `/api/rentals/start` | Start a new bike rental session | As a rider, I want to scan a QR code and start a ride session | Planned |
| `POST` | `/api/rentals/end` | Terminate session & update bike position/lock state | As a rider, I want to return a bike, update its location, and lock it | Planned |
| `GET` | `/api/user/history` | Retrieve user rental and payment history | As a rider, I want to review my past trips and transactions | Planned |
