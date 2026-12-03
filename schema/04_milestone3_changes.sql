-- =====================================================================
-- 04_milestone3_changes.sql
-- Columns the Milestone 3 API needs. Run AFTER 01, 02 and 03.
-- =====================================================================

BEGIN;

-- Smart lock: the lock device polls this value (US: unlock bike / start trip)
ALTER TABLE bikes
    ADD COLUMN lock_state VARCHAR(10) NOT NULL DEFAULT 'LOCKED',
    ADD CONSTRAINT ck_bike_lock_state CHECK (lock_state IN ('LOCKED','UNLOCKED'));

-- Rider profile: PATCH /api/users/me updates name and phone
ALTER TABLE riders
    ADD COLUMN full_name VARCHAR(100),
    ADD COLUMN phone     VARCHAR(20);

-- Ride results: POST /api/rentals/:id/end fills these, GET /api/users/me/stats sums them
ALTER TABLE sessions
    ADD COLUMN distance_km     NUMERIC(6,2),
    ADD COLUMN co2_saved_g     NUMERIC(8,2),
    ADD COLUMN calories_burned NUMERIC(8,2),
    ADD CONSTRAINT ck_sess_results CHECK (
        (distance_km IS NULL OR distance_km >= 0) AND
        (co2_saved_g IS NULL OR co2_saved_g >= 0) AND
        (calories_burned IS NULL OR calories_burned >= 0));

-- Seed data: the bike that is out on the active ride is unlocked
UPDATE bikes SET lock_state = 'UNLOCKED' WHERE bike_status = 'in_use';

COMMIT;
