<h3><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/head-requirements-night.webp"><img src="../assets/head-requirements.webp" alt="User Requirements" width="100%"></picture></h3>

<p align="center">
  <a href="../../README.md"><img src="../../docs/assets/nav-overview.png" alt="Overview" width="200"></a>
  <a href="../../docs/milestone-1/README.md"><img src="../../docs/assets/nav-milestone-1-active.png" alt="Milestone 1" width="200"></a>
  <a href="../../docs/milestone-2/README.md"><img src="../../docs/assets/nav-milestone-2.png" alt="Milestone 2" width="200"></a>
  <a href="../../docs/milestone-3/README.md"><img src="../../docs/assets/nav-milestone-3.png" alt="Milestone 3" width="200"></a>
</p>

## Client Meeting

The client is the course doctor, acting as Product Owner. The whole team sat in one meeting: a main interviewer asked fifteen prepared questions in order, a note taker wrote the answers down, and everyone else took notes of their own. Anything the client did not answer was written down as a team assumption, never as a fact.

<p align="center"><img src="../images/m1/meeting-notes-page.png" alt="A page of the client meeting notes" width="70%"></p>
<p align="center"><sub>A page of the meeting notes. Client answers are written out in full; team assumptions are marked separately underneath.</sub></p>

The meeting fixed the rules the rest of the project is built on:

1. **Only GIU students and staff** may ride, verified by their university email and ID.
2. **Five stations**, three on campus and two at the monorail, shown on Google Maps.
3. **Bikes unlock by QR code**, and a ride session opens on unlock.
4. **Per minute pricing** with a one hour limit, after which the rate goes up.
5. **A green riding area.** Entering the red area triggers an alert and blocks the rider for a set time.
6. **Admins are alerted** when a station drops below five bikes.
7. **The service runs from 7 AM to 10 PM.**

## Requirements Process

The backlog came out of six steps, each with its own document:

1. **Client meeting.** Fifteen questions, the answers, key numbers and action items.
2. **Requirements, twice.** The team wrote its requirements by hand, then an AI drafted its own. A comparison report decided, point by point, whether to adopt, keep or reject each difference.
3. **User stories by hand.** Fifteen stories written by the team.
4. **User stories by AI.** Thirty stories drafted by AI and compared with ours. Two of our stories went against what the client said and were rejected; five of ours added ideas the AI missed.
5. **Team review.** The final backlog of thirty stories, each with a priority and acceptance criteria.
6. **Traceability and screens.** Every story linked back to the meeting, plus a Figma prompt and the wireframes below.

## Product Backlog

Thirty stories: 21 for the Rider, 7 for the Admin and 2 for the Company. The client did not rank features, so the team set priorities from what the client stressed most: GIU only access, QR unlocking, per minute pricing, the riding areas, low bike alerts and tracking.

<p align="center">
  <img src="../images/m1/backlog-overview-page.png" alt="Backlog overview page" width="49%">
  <img src="../images/m1/story-acceptance-criteria-page.png" alt="User stories with acceptance criteria" width="49%">
</p>
<p align="center"><sub>Left: the backlog summary. Right: stories written out with Given, When and Then acceptance criteria.</sub></p>

<details>
<summary><b>User Stories (30)</b></summary>
<br>

| ID | Role | Priority | Story |
|:-:|:-:|:-:|---|
| US-001 | Rider | Must | Register with my GIU email |
| US-002 | Rider | Must | Upload my university ID |
| US-003 | Rider | Must | Log in and reset my password |
| US-004 | Rider | Must | See stations on Google Maps |
| US-005 | Rider | Should | View bike details |
| US-006 | Rider | Must | Unlock a bike with its QR code |
| US-007 | Rider | Could | Type the bike number |
| US-008 | Rider | Must | Follow my ride session |
| US-009 | Rider | Must | Ride past the 1 hour limit |
| US-010 | Rider | Must | Stay inside the allowed area |
| US-011 | Rider | Must | Return a bike to a station |
| US-012 | Rider | Should | Find a free dock when a station is full |
| US-013 | Rider | Must | Pay for my minutes |
| US-014 | Rider | Must | Choose how I pay |
| US-015 | Rider | Should | Subscribe to a plan |
| US-016 | Rider | Should | Get a frequent rider discount |
| US-017 | Rider | Could | Get a referral discount |
| US-018 | Rider | Must | Report a problem |
| US-019 | Rider | Should | Receive notifications |
| US-020 | Rider | Should | Ask the chatbot |
| US-021 | Rider | Should | Manage my profile |
| US-022 | Admin | Must | Manage stations |
| US-023 | Admin | Must | Manage bikes |
| US-024 | Admin | Must | Review rider IDs |
| US-025 | Admin | Must | Get low bike alerts |
| US-026 | Admin | Must | Track bikes on Google Maps |
| US-027 | Admin | Must | Plan maintenance and handle reports |
| US-028 | Admin | Must | Manage areas and blocks |
| US-029 | Company | Should | View usage and revenue |
| US-030 | Company | Must | Set prices and discounts |

</details>

## Wireframes

Low fidelity desktop screens for the Admin and Company dashboards. The code under each screen names the stories it covers, so any screen can be traced back to the backlog.

### Admin and Company Interfaces

<p align="center">
  <img src="../images/m1/wireframe-admin.png" alt="Admin screens: stations and bikes, ID review, live map, maintenance" width="49%">
  <img src="../images/m1/wireframe-admin-company.png" alt="Admin areas and blocks, Company dashboard and pricing" width="49%">
</p>

Admins manage stations and bikes, review uploaded IDs, follow every bike on a live map with low bike alerts, and plan maintenance from problem reports. They also draw the green and red areas and decide how long a block lasts. The Company sees rides, minutes and revenue on a dashboard and sets the rates, plans and discounts.

---

<p align="center">Next: <a href="../milestone-2/README.md"><b>Milestone 2, Database design</b></a></p>
