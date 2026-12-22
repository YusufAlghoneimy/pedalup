<h3><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/head-database-night.webp"><img src="../assets/head-database.webp" alt="Database Design" width="100%"></picture></h3>

<p align="center">
  <a href="../../README.md"><img src="../../docs/assets/nav-overview.png" alt="Overview" width="200"></a>
  <a href="../../docs/milestone-1/README.md"><img src="../../docs/assets/nav-milestone-1.png" alt="Milestone 1" width="200"></a>
  <a href="../../docs/milestone-2/README.md"><img src="../../docs/assets/nav-milestone-2-active.png" alt="Milestone 2" width="200"></a>
  <a href="../../docs/milestone-3/README.md"><img src="../../docs/assets/nav-milestone-3.png" alt="Milestone 3" width="200"></a>
</p>

## Entity Relationship Diagram

<p align="center"><img src="../erd.png" alt="Entity relationship diagram of the Smart Bike Rental App" width="100%"></p>
<p align="center"><sub>Full ERD in crow's foot notation. Editable source: <a href="../erd.drawio">erd.drawio</a>, opens at <a href="https://app.diagrams.net">app.diagrams.net</a>.</sub></p>

Every line carries a name that reads from parent to child, such as *riders rides sessions*, and a cardinality at both ends. Primary keys are underlined, foreign keys are in italics, and unique natural keys are marked UK. The diagram is easiest to read in three parts.

### Users and Access Control

<p align="center"><img src="../images/m2/erd-riders-and-access.png" alt="Riders, admins, ID verification, blocks, areas and notifications" width="80%"></p>

Each role has its own table, because a rider, an admin and a company store different data and get different permissions. A rider submits an ID photo that an admin reviews. Admins draw the green and red areas, and a rider who breaks an area rule or leaves a ride unpaid gets a block with a start and an end time. Notifications go to either a rider or an admin, never both.

### Rides, Stations and Bikes

<p align="center"><img src="../images/m2/erd-rides-stations-bikes.png" alt="Sessions, complaints, maintenance, stations, docks and bikes" width="80%"></p>

This is the heart of the service. A station contains docks, and a dock holds at most one bike, so a full station is simply a station with no empty dock. Every ride is one row in `sessions`, linking the rider, the bike, the start and end stations and the pricing rule that applied. Problems reported by riders land in `complaints`, and an admin can turn a complaint into a maintenance task for a technician.

### Pricing and Payments

<p align="center"><img src="../images/m2/erd-money.png" alt="Subscriptions, payments, plans, companies and discounts" width="80%"></p>

The company owns the prices. A change of price creates a new row in `pricing_rules` with its own start date, so an old ride keeps the price it was charged. A payment covers either one ride or one subscription and applies at most one discount, which keeps the model free of any unresolved many to many relationship.

## Design Conventions

1. **Names.** Lowercase `snake_case`, plural table names, and every primary key named `<table>_id`.
2. **Third normal form.** No repeating groups, no partial or transitive dependencies.
3. **Every foreign key has a deliberate `ON DELETE` rule:** history such as rides and payments is protected, optional links are cleared, and pure child rows such as docks go with their parent.
4. **Business rules live in the database.** Check constraints cover statuses, email format, ride times and amounts, and partial unique indexes allow only one active ride per rider and per bike.
5. **Time values carry a time zone,** so the database and the API always agree on how long a ride lasted.

## Database Setup

The schema is built by three scripts in [`schema/`](../../schema), run in order on an empty database.

1. [`01_create_tables.sql`](../../schema/01_create_tables.sql) creates all 19 tables in dependency order, with their keys, defaults and 32 foreign keys.
2. [`02_constraints_indexes.sql`](../../schema/02_constraints_indexes.sql) adds the business rule checks, the partial unique indexes and an index on every foreign key.
3. [`03_seed_data.sql`](../../schema/03_seed_data.sql) fills every table with a few realistic rows, so each relationship can be seen working, and ends with a row count per table.

In pgAdmin: create a database named `smart_bike_rental`, open **Tools → Query Tool**, run the three files in order with **F5**, then refresh **Schemas → public → Tables** to see the nineteen tables.

## Requirements Traceability

Every Must story is covered by at least one table.

<details>
<summary><b>Table to User Story Mapping</b></summary>
<br>

| Table | User stories |
|---|---|
| `riders` | US-001, US-002, US-003, US-017, US-021 |
| `admins` | US-022 to US-028 |
| `companies` | US-029, US-030 |
| `id_verifications` | US-002, US-024 |
| `notifications` | US-009, US-010, US-019, US-024 |
| `stations` | US-004, US-011, US-012, US-022 |
| `docks` | US-004, US-011, US-012 |
| `bikes` | US-005, US-006, US-007, US-023, US-026 |
| `station_alerts` | US-025 |
| `areas` | US-004, US-010, US-028 |
| `pricing_rules` | US-008, US-009, US-030 |
| `subscription_plans` | US-015, US-030 |
| `subscriptions` | US-015, US-021 |
| `sessions` | US-006, US-008, US-009, US-011, US-012, US-021 |
| `discounts` | US-016, US-017, US-030 |
| `payments` | US-013, US-014, US-016 |
| `blocks` | US-006, US-010, US-028 |
| `complaints` | US-018, US-027 |
| `maintenance_tasks` | US-026, US-027 |

US-020 (chatbot) and US-029 (dashboard) need no table of their own: the chatbot stores nothing, and the dashboard is computed from rides, payments and subscriptions.

</details>

---

<p align="center">Previous: <a href="../milestone-1/README.md"><b>Milestone 1</b></a> &nbsp;&nbsp;·&nbsp;&nbsp; Next: <a href="../milestone-3/README.md"><b>Milestone 3, Backend API</b></a> (in progress)</p>
