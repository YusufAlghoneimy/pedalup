-- ============================================================
-- 07_campus_stations.sql  (run after 01-06; safe to run again)
-- The stations at their real places around the GIU campus:
--   Campus             inside the campus (was the Engineering Block)
--   Dorms              by the green park east of the campus
--   Monorail Station   by the highway north of the business district
-- Main Gate becomes the Monorail Station (it keeps its docks and bikes).
-- Library Plaza is removed: its docks, bikes, rides and reports move to
-- the Campus station first, so no history is lost.
-- ============================================================
BEGIN;

-- Main Gate -> Monorail Station
UPDATE stations
SET station_name = 'Monorail Station', station_type = 'hub', latitude = 30.014950, longitude = 31.699380
WHERE station_name IN ('Main Gate', 'Monorail Station');

-- The Engineering Block becomes "Campus", inside the campus
UPDATE stations SET station_name = 'Campus', station_type = 'campus', latitude = 30.004600, longitude = 31.701200
WHERE station_name IN ('Engineering Block', 'Campus');

-- Dorms moves beside the green park
UPDATE stations SET station_type = 'campus', latitude = 30.013300, longitude = 31.718360
WHERE station_name = 'Dorms';

-- Library Plaza: everything that points at it moves to the Campus station
WITH old AS (SELECT station_id FROM stations WHERE station_name = 'Library Plaza'),
     eng AS (SELECT station_id FROM stations WHERE station_name = 'Campus')
UPDATE docks SET station_id = (SELECT station_id FROM eng) WHERE station_id = (SELECT station_id FROM old);

WITH old AS (SELECT station_id FROM stations WHERE station_name = 'Library Plaza'),
     eng AS (SELECT station_id FROM stations WHERE station_name = 'Campus')
UPDATE station_alerts SET station_id = (SELECT station_id FROM eng) WHERE station_id = (SELECT station_id FROM old);

WITH old AS (SELECT station_id FROM stations WHERE station_name = 'Library Plaza'),
     eng AS (SELECT station_id FROM stations WHERE station_name = 'Campus')
UPDATE sessions SET start_station_id = (SELECT station_id FROM eng) WHERE start_station_id = (SELECT station_id FROM old);

WITH old AS (SELECT station_id FROM stations WHERE station_name = 'Library Plaza'),
     eng AS (SELECT station_id FROM stations WHERE station_name = 'Campus')
UPDATE sessions SET end_station_id = (SELECT station_id FROM eng) WHERE end_station_id = (SELECT station_id FROM old);

WITH old AS (SELECT station_id FROM stations WHERE station_name = 'Library Plaza'),
     eng AS (SELECT station_id FROM stations WHERE station_name = 'Campus')
UPDATE complaints SET station_id = (SELECT station_id FROM eng) WHERE station_id = (SELECT station_id FROM old);

DELETE FROM stations WHERE station_name = 'Library Plaza';

-- Dock counts follow the docks each station now has
UPDATE stations s
SET total_docks     = c.total,
    docks_available = c.free
FROM (
  SELECT station_id, COUNT(*) AS total, COUNT(*) FILTER (WHERE dock_status = 'available') AS free
  FROM docks GROUP BY station_id
) c
WHERE s.station_id = c.station_id;

-- Docked bikes stand where their station is
UPDATE bikes b
SET latitude = s.latitude, longitude = s.longitude
FROM docks d JOIN stations s ON s.station_id = d.station_id
WHERE b.dock_id = d.dock_id;

COMMIT;
