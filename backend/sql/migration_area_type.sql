-- Adds broad area categories for aggregated public Insights while retaining
-- each report's location_name for matching and map display.
USE foundit_db;

ALTER TABLE items
  ADD COLUMN area_type ENUM('ACADEMIC','DINING','RECREATION','OUTDOOR','OTHER') NOT NULL DEFAULT 'OTHER' AFTER location_name;

UPDATE items
SET area_type = CASE
  WHEN LOWER(location_name) REGEXP 'cafeteria|food|dining|restaurant|canteen|cafe|mall' THEN 'DINING'
  WHEN LOWER(location_name) REGEXP 'sports|gym|court|stadium|field|pool|recreation' THEN 'RECREATION'
  WHEN LOWER(location_name) REGEXP 'park|garden|gate|street|road|plaza|outdoor' THEN 'OUTDOOR'
  WHEN LOWER(location_name) REGEXP 'library|community|civic|municipal|government|station|museum|clinic|hospital|building|chapel|facility|service' THEN 'ACADEMIC'
  ELSE 'OTHER'
END;
