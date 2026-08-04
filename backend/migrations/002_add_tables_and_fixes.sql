-- Compatibility migration reserved for existing installations.
--
-- New installations receive the complete normalized schema, charset/collation,
-- indexes, foreign keys, model catalog seed data, GitHub connections, and
-- message attachments directly from 001_initial_schema.sql.
--
-- This file intentionally performs no schema changes so executing migrations in
-- order remains safe for fresh environments. Existing deployments that already
-- ran the previous 001/002 pair should use a dedicated production migration
-- generated from their live schema diff.

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

START TRANSACTION;
COMMIT;
