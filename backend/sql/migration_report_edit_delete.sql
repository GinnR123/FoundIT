-- Enables owner-managed report updates and reversible soft deletion.
USE foundit_db;

ALTER TABLE items ADD COLUMN deleted_at DATETIME NULL AFTER image_public_id;
