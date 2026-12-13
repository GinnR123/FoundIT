-- Synthetic demo reports only. This script creates NO user or admin accounts.
-- Use only in a demo/staging database, or when you intentionally want fictional
-- reports visible on the public site. Do not use these as real community reports.
-- Run once, after the normal schema and migrations are installed.
-- After import, refresh the analytics warehouse with: npm run etl

USE foundit_db;

INSERT INTO items
  (user_id, full_name, contact_info, contact_public, type, title, description,
   category, location_name, area_type, latitude, longitude, status, matched_item_id,
   image_url, image_public_id, created_at)
VALUES
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Black wallet', 'Fictional sample report for previewing the Lost & Found feed.',
   'Wallet / Bag', 'Public facility', 'ACADEMIC', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Blue notebook', 'Fictional sample report for previewing the Lost & Found feed.',
   'Other', 'Public facility', 'ACADEMIC', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Photo ID holder', 'Fictional sample report; no real person or contact details are included.',
   'ID / Document', 'Public facility', 'ACADEMIC', NULL, NULL, 'RESOLVED', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Calculator', 'Fictional sample report for previewing category and status filters.',
   'Gadget', 'Public facility', 'ACADEMIC', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 11 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Set of keys', 'Fictional sample report for previewing the Lost & Found feed.',
   'Keys', 'Public facility', 'ACADEMIC', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 15 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Gray jacket', 'Fictional sample report; no real person or contact details are included.',
   'Other', 'Public facility', 'ACADEMIC', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 19 DAY)),

  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Reusable water bottle', 'Fictional sample report for previewing the Lost & Found feed.',
   'Other', 'Dining area', 'DINING', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Lunch bag', 'Fictional sample report for previewing category and status filters.',
   'Wallet / Bag', 'Dining area', 'DINING', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Earbud case', 'Fictional sample report; no real person or contact details are included.',
   'Gadget', 'Dining area', 'DINING', NULL, NULL, 'RESOLVED', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Umbrella', 'Fictional sample report for previewing the Lost & Found feed.',
   'Other', 'Dining area', 'DINING', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 13 DAY)),

  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Sports bag', 'Fictional sample report for previewing category and status filters.',
   'Wallet / Bag', 'Recreation area', 'RECREATION', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Fitness tracker', 'Fictional sample report; no real person or contact details are included.',
   'Gadget', 'Recreation area', 'RECREATION', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Water bottle', 'Fictional sample report for previewing the Lost & Found feed.',
   'Other', 'Recreation area', 'RECREATION', NULL, NULL, 'RESOLVED', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 24 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Cap', 'Fictional sample report for previewing category and status filters.',
   'Other', 'Recreation area', 'RECREATION', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 35 DAY)),

  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Small pet carrier', 'Fictional sample report; no real person or contact details are included.',
   'Pet', 'Outdoor area', 'OUTDOOR', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Key ring', 'Fictional sample report for previewing the Lost & Found feed.',
   'Keys', 'Outdoor area', 'OUTDOOR', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 12 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'LOST',
   '[DEMO] Book tote', 'Fictional sample report for previewing category and status filters.',
   'Wallet / Bag', 'Outdoor area', 'OUTDOOR', NULL, NULL, 'OPEN', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 27 DAY)),
  (NULL, 'FoundIt Demo Data', 'DEMO DATA ONLY', 0, 'FOUND',
   '[DEMO] Scarf', 'Fictional sample report; no real person or contact details are included.',
   'Other', 'Outdoor area', 'OUTDOOR', NULL, NULL, 'RESOLVED', NULL, NULL, NULL, DATE_SUB(NOW(), INTERVAL 42 DAY));
