-- ── MwanaLearn — XAMPP MySQL Setup ──────────────────────────────────────────
-- Run this once in phpMyAdmin (http://localhost/phpmyadmin)
-- or in the XAMPP MySQL shell.
--
-- TypeORM synchronize:true will auto-create all tables on first connect,
-- so you only need to create the database itself.

CREATE DATABASE IF NOT EXISTS mwanalearn
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Confirm it was created
SHOW DATABASES LIKE 'mwanalearn';
