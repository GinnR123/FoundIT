-- FoundIt SEED DATA — 100% SYNTHETIC sample data for testing only.
-- All names, emails, phone numbers and coordinates are invented; any
-- resemblance to real people or places is coincidental.
-- Password for every demo user: "password123" (verified bcrypt hash below).
-- Run AFTER schema.sql: mysql -u root -p < sql/seed.sql

USE foundit_db;

-- ------------------------------------------------------------------
-- Users (4 demo accounts; password123 for all)
-- ------------------------------------------------------------------
INSERT INTO users (id, full_name, email, password_hash, role, policy_version, policy_accepted_at, created_at) VALUES
(1, 'Alex Rivera',   'alex@example.com',    '$2b$10$sgiTp6HiUhjd2nU5RSAM4.KYFW1lK6Qv3jRb3IR5.uvOVhbThz.Xa', 'USER',  'v1.0', '2026-10-01 08:15:00', '2026-10-01 08:15:00'),
(2, 'Bea Santos',    'bea@example.com',     '$2b$10$sgiTp6HiUhjd2nU5RSAM4.KYFW1lK6Qv3jRb3IR5.uvOVhbThz.Xa', 'USER',  'v1.0', '2026-10-03 10:30:00', '2026-10-03 10:30:00'),
(3, 'Carlo Mendoza', 'carlo@example.com',   '$2b$10$sgiTp6HiUhjd2nU5RSAM4.KYFW1lK6Qv3jRb3IR5.uvOVhbThz.Xa', 'USER',  'v1.0', '2026-10-05 14:45:00', '2026-10-05 14:45:00'),
(4, 'Admin User',    'admin@example.com',   '$2b$10$sgiTp6HiUhjd2nU5RSAM4.KYFW1lK6Qv3jRb3IR5.uvOVhbThz.Xa', 'ADMIN', 'v1.0', '2026-10-01 09:00:00', '2026-10-01 09:00:00');

-- ------------------------------------------------------------------
-- Items — 32 synthetic rows (the exact 16 columns)
-- ------------------------------------------------------------------
INSERT INTO items
(id, user_id, full_name, contact_info, type, title, description, category, location_name, latitude, longitude, status, matched_item_id, image_url, image_public_id, created_at) VALUES
-- Resolved pair 1: wallet
(1,  1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Black leather wallet',       'Bifold black leather wallet with school ID and two bank cards inside.',               'Wallet / Bag',    'Main Library',            14.650700, 121.102900, 'RESOLVED', 2,  NULL, NULL, '2026-10-06 09:20:00'),
(2,  NULL, 'Community Member', '0917-000-1101',     'FOUND', 'Black bifold wallet',         'Found a black leather bifold wallet near the second-floor study area.',               'Wallet / Bag',    'Main Library',            14.650500, 121.102800, 'RESOLVED', 1,  NULL, NULL, '2026-10-06 15:40:00'),
-- Resolved pair 2: ID card
(3,  2,    'Bea Santos',    'bea@example.com',      'LOST',  'Student ID card',            'Lost my university ID card, name printed on the back, blue lanyard attached.',         'ID / Document',   'Engineering Building',    14.648900, 121.105600, 'RESOLVED', 4,  NULL, NULL, '2026-10-08 11:05:00'),
(4,  NULL, 'Community Member', '0917-000-1102',     'FOUND', 'ID card on blue lanyard',     'ID card on a blue lanyard found on a desk in room 302. Turned in same day.',           'ID / Document',   'Engineering Building',    14.649000, 121.105800, 'RESOLVED', 3,  NULL, NULL, '2026-10-08 16:20:00'),
-- Resolved pair 3: calculator
(5,  3,    'Carlo Mendoza', 'carlo@example.com',    'LOST',  'Calculator TI-84',           'Graphing calculator with my initials "C.M." written on the back cover.',               'Gadget',          'Math Department',         14.650300, 121.106000, 'RESOLVED', 6,  NULL, NULL, '2026-10-20 10:00:00'),
(6,  NULL, 'Community Member', '0917-000-1103',     'FOUND', 'Graphing calculator',         'TI-84 calculator with initials on the cover found in a classroom drawer.',             'Gadget',          'Math Department',         14.650200, 121.106100, 'RESOLVED', 5,  NULL, NULL, '2026-10-20 15:35:00'),
-- Resolved pair 4: umbrella
(7,  2,    'Bea Santos',    'bea@example.com',      'LOST',  'Yellow umbrella',            'Compact yellow umbrella with a curved wooden handle.',                                 'Other',           'Main Library',            14.650400, 121.103100, 'RESOLVED', 8,  NULL, NULL, '2026-11-18 08:35:00'),
(8,  NULL, 'Community Member', '0917-000-1104',     'FOUND', 'Yellow umbrella',             'Yellow umbrella with a wooden handle left at the library entrance.',                   'Other',           'Main Library',            14.650300, 121.103200, 'RESOLVED', 7,  NULL, NULL, '2026-11-18 10:10:00'),
-- Open candidate pairs (matched_item_id NULL — not yet resolved)
(9,  3,    'Carlo Mendoza', 'carlo@example.com',    'LOST',  'Black JBL earbuds case',     'Small black charging case for wireless earbuds, sticker on the lid, left in lecture hall.','Gadget',          'Science Lecture Hall B',  14.651200, 121.104000, 'OPEN',     NULL, NULL, NULL, '2026-10-12 13:10:00'),
(10, NULL, 'Community Member', '0917-000-1105',     'FOUND', 'Wireless earbuds in case',    'Black earbuds charging case found under a seat in the lecture hall.',                  'Gadget',          'Science Lecture Hall B',  14.651100, 121.104100, 'OPEN',     NULL, NULL, NULL, '2026-10-12 18:00:00'),
(11, 1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Set of house keys',          'Keyring with three keys and a small red flashlight charm.',                            'Keys',            'Campus Gate 2',           14.647800, 121.101200, 'OPEN',     NULL, NULL, NULL, '2026-10-15 07:45:00'),
(12, NULL, 'Community Member', '0917-000-1106',     'FOUND', 'Keys with red charm',         'Three keys on a ring with a red flashlight charm found by the gate.',                  'Keys',            'Campus Gate 2',           14.647900, 121.101300, 'OPEN',     NULL, NULL, NULL, '2026-10-15 12:30:00'),
(13, 2,    'Bea Santos',    'bea@example.com',      'LOST',  'Gray jacket',                'Medium gray jacket with a phone in the left pocket and a bookstore receipt.',          'Other',           'Student Center',          14.649900, 121.103500, 'OPEN',     NULL, NULL, NULL, '2026-10-18 17:25:00'),
(14, NULL, 'Community Member', '0917-000-1107',     'FOUND', 'Gray jacket on bench',        'Medium gray jacket left on a bench outside the student center.',                       'Other',           'Student Center',          14.650000, 121.103400, 'OPEN',     NULL, NULL, NULL, '2026-10-18 20:10:00'),
(15, 1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Green backpack',             'North Face backpack, green, holds textbooks and a lunchbox.',                          'Wallet / Bag',    'Cafeteria',               14.649500, 121.102000, 'OPEN',     NULL, NULL, NULL, '2026-10-22 12:15:00'),
(16, NULL, 'Community Member', '0917-000-1108',     'FOUND', 'Green backpack',              'Green backpack found near the cafeteria entrance, contents untouched.',                'Wallet / Bag',    'Cafeteria',               14.649400, 121.102100, 'OPEN',     NULL, NULL, NULL, '2026-10-22 13:50:00'),
(17, 2,    'Bea Santos',    'bea@example.com',      'LOST',  'Orange tabby cat',           'Friendly orange tabby, no collar, answers to "Mango". Went missing near the dorms.',   'Pet',             'Sunrise Dormitory',       14.653000, 121.100500, 'OPEN',     NULL, NULL, NULL, '2026-10-25 08:00:00'),
(18, NULL, 'Community Member', '0917-000-1109',     'FOUND', 'Orange tabby cat wandering',  'Friendly orange tabby with no collar found near the dormitory playground.',            'Pet',             'Sunrise Dormitory',       14.653100, 121.100400, 'OPEN',     NULL, NULL, NULL, '2026-10-25 19:30:00'),
(19, 3,    'Carlo Mendoza', 'carlo@example.com',    'LOST',  'White phone case with cards','Phone case holding a transit card and an ID photo, dropped somewhere on campus.',     'Wallet / Bag',    'Sports Complex',          14.652500, 121.107000, 'OPEN',     NULL, NULL, NULL, '2026-11-02 09:40:00'),
(20, NULL, 'Community Member', '0917-000-1110',     'FOUND', 'Phone case with cards',       'White phone case containing a transit card and a small photo, found at the sports complex.','Wallet / Bag',   'Sports Complex',          14.652400, 121.107100, 'OPEN',     NULL, NULL, NULL, '2026-11-02 14:20:00'),
(21, 1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Biology lab manual',         'Spiral-bound biology lab manual with handwritten notes on pages 40-55.',               'ID / Document',   'Science Lecture Hall B',  14.651300, 121.103900, 'OPEN',     NULL, NULL, NULL, '2026-11-05 10:50:00'),
(22, NULL, 'Community Member', '0917-000-1111',     'FOUND', 'Lab manual with notes',       'Spiral biology manual with notes found on a lecture hall seat.',                       'ID / Document',   'Science Lecture Hall B',  14.651200, 121.104200, 'OPEN',     NULL, NULL, NULL, '2026-11-05 16:05:00'),
(23, 2,    'Bea Santos',    'bea@example.com',      'LOST',  'Silver necklace',            'Thin silver chain necklace with a small heart pendant, sentimental value.',            'Other',           'Campus Chapel',           14.648200, 121.101800, 'OPEN',     NULL, NULL, NULL, '2026-11-08 18:30:00'),
(24, NULL, 'Community Member', '0917-000-1112',     'FOUND', 'Necklace on pew',             'Silver necklace with heart pendant found on a chapel pew after evening service.',      'Other',           'Campus Chapel',           14.648100, 121.101900, 'OPEN',     NULL, NULL, NULL, '2026-11-08 21:15:00'),
(25, 3,    'Carlo Mendoza', 'carlo@example.com',    'LOST',  'Bicycle lock keys',          'Small brass key for a U-lock, on a green rubber keychain.',                            'Keys',            'Bike Racks',              14.649800, 121.104500, 'OPEN',     NULL, NULL, NULL, '2026-11-12 07:20:00'),
(26, NULL, 'Community Member', '0917-000-1113',     'FOUND', 'Brass key green fob',         'Single brass key on a green rubber fob found beside the bike racks.',                  'Keys',            'Bike Racks',              14.649700, 121.104600, 'OPEN',     NULL, NULL, NULL, '2026-11-12 11:45:00'),
(27, 1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Prescription glasses',       'Black-framed prescription glasses in a hard case, left in a classroom.',               'Other',           'Humanities Building',     14.650800, 121.103200, 'OPEN',     NULL, NULL, NULL, '2026-11-15 14:00:00'),
(28, NULL, 'Community Member', '0917-000-1114',     'FOUND', 'Glasses in black case',       'Black-framed glasses in a hard shell case found on a desk in the humanities building.', 'Other',          'Humanities Building',     14.650900, 121.103100, 'OPEN',     NULL, NULL, NULL, '2026-11-15 17:25:00'),
(29, 3,    'Carlo Mendoza', 'carlo@example.com',    'LOST',  'USB flash drive 32GB',       'Black 32GB flash drive with a blue cap, contains thesis drafts.',                      'Gadget',          'Computer Lab 3',          14.651000, 121.105000, 'OPEN',     NULL, NULL, NULL, '2026-11-24 15:55:00'),
(30, 1,    'Alex Rivera',   'alex@example.com',     'LOST',  'Blue water bottle',          'Half-full blue water bottle with a white cap, left in the cafeteria.',                 'Other',           'Cafeteria',               14.649600, 121.102200, 'OPEN',     NULL, NULL, NULL, '2026-11-20 11:15:00'),
(31, NULL, 'Community Member', '0917-000-1115',     'FOUND', 'Blue water bottle',           'Half-full blue water bottle with a white cap found on a cafeteria table.',             'Other',           'Cafeteria',               14.649500, 121.102300, 'OPEN',     NULL, NULL, NULL, '2026-11-20 13:05:00'),
(32, 2,    'Bea Santos',    'bea@example.com',      'LOST',  'Leather wallet with cards',  'Tan leather wallet with a library card and bus pass inside.',                          'Wallet / Bag',    'Sports Complex',          14.652600, 121.106900, 'OPEN',     NULL, NULL, NULL, '2026-11-26 16:40:00');

-- Reset auto-increment counters past the seeded ids
ALTER TABLE users  AUTO_INCREMENT = 5;
ALTER TABLE items  AUTO_INCREMENT = 33;

-- Give seeded locations broad, non-specific area groupings for Insights.
UPDATE items
SET area_type = CASE
  WHEN LOWER(location_name) REGEXP 'library|classroom|lecture|lab|department|building|chapel|dorm|campus|school|university' THEN 'ACADEMIC'
  WHEN LOWER(location_name) REGEXP 'cafeteria|food|dining|restaurant|canteen|cafe|mall' THEN 'DINING'
  WHEN LOWER(location_name) REGEXP 'sports|gym|court|stadium|field|pool|recreation' THEN 'RECREATION'
  WHEN LOWER(location_name) REGEXP 'park|garden|gate|street|road|plaza|outdoor' THEN 'OUTDOOR'
  ELSE 'OTHER'
END;
