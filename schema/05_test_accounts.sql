-- ============================================================
-- 05_test_accounts.sql  (run after 01-04, for local testing only)
-- Creates an admin who can log in, so the Postman collection
-- runs on a fresh database:  admin@giu-uni.de / Admin12345
-- The seed data in 03 only has placeholder password hashes.
-- Riders are created by the collection itself (Register rider).
-- ============================================================
INSERT INTO admins (admin_email, password_hash)
SELECT 'admin@giu-uni.de', '$2b$10$FFd49Tk0WfTGU7Qw0avTtuJ2ZjVQJ/jRAilGU3l2lfjI3g8rpAky2'
WHERE NOT EXISTS (SELECT 1 FROM admins WHERE lower(admin_email) = 'admin@giu-uni.de');
