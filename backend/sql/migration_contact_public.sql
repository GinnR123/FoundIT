-- Existing databases only: run once to add the owner-controlled visibility flag.
-- Fresh databases created from schema.sql already contain this column.
USE foundit_db;

ALTER TABLE items
  ADD COLUMN contact_public TINYINT(1) NOT NULL DEFAULT 0 AFTER contact_info;
