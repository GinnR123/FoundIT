-- FoundIt database schema
-- Run: mysql -u root -p < sql/schema.sql

CREATE DATABASE IF NOT EXISTS foundit_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE foundit_db;

-- ------------------------------------------------------------------
-- Operational tables
-- ------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  role ENUM('USER','ADMIN') DEFAULT 'USER',
  google_id VARCHAR(255) NULL UNIQUE,
  policy_version VARCHAR(20) NULL,
  policy_accepted_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Operational report fields, including image metadata and contact visibility.
CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  full_name VARCHAR(100) DEFAULT 'Community Member',
  contact_info VARCHAR(150) NOT NULL,
  contact_public TINYINT(1) NOT NULL DEFAULT 0,
  type ENUM('LOST','FOUND') NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(50) NOT NULL,
  location_name VARCHAR(150) NOT NULL,
  -- ACADEMIC is a legacy stored value displayed in the UI as a public building/service area.
  area_type ENUM('ACADEMIC','DINING','RECREATION','OUTDOOR','OTHER') NOT NULL DEFAULT 'OTHER',
  latitude DOUBLE NULL,
  longitude DOUBLE NULL,
  status ENUM('OPEN','RESOLVED') DEFAULT 'OPEN',
  matched_item_id INT NULL,
  image_url VARCHAR(500) NULL,
  image_public_id VARCHAR(255) NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_items_status_created_at (status, created_at),
  INDEX idx_items_type_status (type, status),
  CONSTRAINT fk_items_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------------
-- Data warehouse tables (star schema, dw_ prefix)
-- ------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dw_etl_runs (
  run_id INT AUTO_INCREMENT PRIMARY KEY,
  ran_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  extracted_count INT,
  rejected_count INT,
  loaded_count INT
);

CREATE TABLE IF NOT EXISTS dw_dim_date (
  date_key INT PRIMARY KEY,          -- format YYYYMMDD
  full_date DATE UNIQUE,
  day_of_week VARCHAR(15),
  week_number INT,
  month_name VARCHAR(15)
);

CREATE TABLE IF NOT EXISTS dw_dim_category (
  category_key INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(50) UNIQUE
);

CREATE TABLE IF NOT EXISTS dw_dim_location (
  location_key INT AUTO_INCREMENT PRIMARY KEY,
  location_name VARCHAR(150) UNIQUE,
  zone_group VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS dw_fact_item_reports (
  fact_id INT AUTO_INCREMENT PRIMARY KEY,
  source_item_id INT UNIQUE,
  date_key INT,
  category_key INT,
  location_key INT,
  item_type ENUM('LOST','FOUND'),
  report_count INT DEFAULT 1,
  is_resolved TINYINT(1) DEFAULT 0,
  hours_to_resolve DECIMAL(10,2) NULL,
  has_match TINYINT(1) DEFAULT 0,
  CONSTRAINT fk_fact_date FOREIGN KEY (date_key) REFERENCES dw_dim_date(date_key),
  CONSTRAINT fk_fact_category FOREIGN KEY (category_key) REFERENCES dw_dim_category(category_key),
  CONSTRAINT fk_fact_location FOREIGN KEY (location_key) REFERENCES dw_dim_location(location_key)
);
