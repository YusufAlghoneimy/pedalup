-- ============================================================
-- 06_seed_ride_metrics.sql  (run after 01-05)
-- The seeded completed rides in 03 were made before 04 added the
-- distance, CO2 and calorie columns, so they had none and the
-- Profile totals showed 0. This gives each one a realistic campus
-- distance, with the same formulas as src/utils/sustainability.js:
-- CO2 saved = 120 g per km, calories = 30 kcal per km.
-- Rides ended in the app store their own numbers when they end.
-- ============================================================
UPDATE sessions AS s
SET distance_km     = m.km,
    co2_saved_g     = m.km * 120,
    calories_burned = m.km * 30
FROM (VALUES
  (1, 3.10),   -- rider01, 25 min
  (2, 4.80),   -- rider02, 40 min
  (3, 6.20),   -- rider05, 55 min
  (6, 9.50),   -- rider03, 90 min
  (7, 2.60)    -- rider01, 20 min
) AS m(session_id, km)
WHERE s.session_id = m.session_id
  AND s.session_status = 'completed'
  AND s.distance_km IS NULL;
