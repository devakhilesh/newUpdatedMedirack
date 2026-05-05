
-- =======================================================================
--                        Chemist Management Tables 
-- =======================================================================

-- ===========================
-- TABLE: chemist_shop_details 
-- ===========================
SET FOREIGN_KEY_CHECKS = 0;

-- DROP DATABASE IF EXISTS defaultdb;
-- CREATE DATABASE IF NOT EXISTS defaultdb;
-- USE defaultdb;

-- ALTER TABLE chemist_shop_details
-- ADD COLUMN m_pin CHAR(4) DEFAULT NULL,
-- ADD COLUMN is_mpin TINYINT(1) DEFAULT 0;

CREATE TABLE IF NOT EXISTS chemist_shop_details (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  google_id VARCHAR(100) UNIQUE,
  facebook_id VARCHAR(100) UNIQUE,
  role VARCHAR(10) DEFAULT 'chemist',
  mobile VARCHAR(20) UNIQUE,
  email VARCHAR(191) UNIQUE NOT NULL,
  owner_name VARCHAR(191),
  store_name VARCHAR(191),
  shop_type ENUM('retail','wholesale','both'),
  store_id VARCHAR(50) UNIQUE,
  address_1 TEXT,
  address_2 TEXT,
  city VARCHAR(100),
  country VARCHAR(100),
  pincode VARCHAR(20),
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  opening_time TIME,
  closing_time TIME,
  home_delivery TINYINT(1) DEFAULT 0,
  delivery_radius INT,
  status ENUM('pending','under_review','approved','rejected') DEFAULT 'pending',
  rejection_reason TEXT,
  is_active TINYINT(1) DEFAULT 1,
  is_profile_completed TINYINT(1) DEFAULT 0,
  m_pin CHAR(4) DEFAULT NULL,
  is_mpin TINYINT(1) DEFAULT 0,
  fcm_token VARCHAR(255),
  terms_accepted TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


-- CREATE INDEX idx_chemist_status ON chemist_shop_details(status);
-- CREATE INDEX idx_google_id ON chemist_shop_details(google_id);
-- CREATE INDEX idx_facebook_id ON chemist_shop_details(facebook_id);


-- ===========================
-- TABLE: chemist_kyc 
-- ===========================

-- ALTER TABLE chemist_kyc
-- ADD COLUMN status 
-- ENUM('pending','under_review','approved','rejected') 
-- DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS chemist_kyc (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(60) NOT NULL,
  aadhaar_number VARCHAR(20) NOT NULL,
  pan_number VARCHAR(20) NOT NULL,
  aadhaar_front VARCHAR(500) NOT NULL,
  aadhaar_back VARCHAR(500) NOT NULL,
  pan_file VARCHAR(500) NOT NULL,
  status ENUM('pending','under_review','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

CONSTRAINT fk_kyc_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;



-- ===========================
-- TABLE: drug_licenses 
-- ===========================

-- ALTER TABLE drug_licenses
-- ADD COLUMN status 
-- ENUM('pending','under_review','approved','rejected') 
-- DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS drug_licenses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NOT NULL,
  license_number VARCHAR(100) NOT NULL,
  expiry_date DATE NOT NULL,
  license_file VARCHAR(500) NOT NULL,
  status ENUM('pending','under_review','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_drug_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;



-- ===========================
-- TABLE: pharmacists
-- ===========================

-- ALTER TABLE pharmacists
-- ADD COLUMN status 
-- ENUM('pending','under_review','approved','rejected') 
-- DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS pharmacists (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NOT NULL,
  name VARCHAR(191) NOT NULL,
  registration_number VARCHAR(100) NOT NULL,
  certificate_file VARCHAR(500) NOT NULL,
  status ENUM('pending','under_review','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

 CONSTRAINT fk_pharmacist_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;



-- ===================================
-- TABLE: chemist_bank_gst_statements
-- ===================================

-- ALTER TABLE chemist_bank_gst_statements
-- ADD COLUMN status 
-- ENUM('pending','under_review','approved','rejected') 
-- DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS chemist_bank_gst_statements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NOT NULL UNIQUE,
  account_name VARCHAR(191) NOT NULL,
  bank_name VARCHAR(191) NOT NULL,
  account_number VARCHAR(50) NOT NULL,
  ifsc_code VARCHAR(20) NOT NULL,
  cancelled_cheque VARCHAR(500) NOT NULL,
  gst_number VARCHAR(50) UNIQUE,
  gst_certificate VARCHAR(500),
  status ENUM('pending','under_review','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

CONSTRAINT fk_bank_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;




-- ===========================
-- TABLE: chemist_shop_images
-- ===========================


CREATE TABLE IF NOT EXISTS chemist_shop_images (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NOT NULL,
  image_inside VARCHAR(500) NOT NULL,
  image_outside VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
CONSTRAINT fk_image_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;


-- ==============================================
--               Customer Details Table
-- ==============================================

-- ALTER TABLE chemist_customer_details
-- ADD UNIQUE KEY uniq_customer_unique_id (customer_unique_id);

CREATE TABLE IF NOT EXISTS chemist_customer_details (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  chemist_id INT UNSIGNED NULL,

  email VARCHAR(191) NOT NULL UNIQUE,

  customer_name VARCHAR(191) NOT NULL,
  mobile_number VARCHAR(20) NULL,

  age INT NULL,
  gender ENUM('male','female','other') NULL,

  address_line_1 TEXT NULL,
  address_line_2 TEXT NULL,

  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  pincode VARCHAR(10) NULL,
  store_id VARCHAR(50) NULL,
  customer_unique_id VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_customer_details_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE
) ENGINE=InnoDB;

-- =====================================================================================================

--                              Customer Tables

-- ====================================================================================================



CREATE TABLE IF NOT EXISTS blacklist_tokens (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL UNIQUE,
  token TEXT NOT NULL,
  role ENUM('chemist','customer','family') DEFAULT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_user_id (user_id),
  KEY idx_expires_at (expires_at),
  UNIQUE KEY uniq_token_hash (token(255))
) ENGINE=InnoDB;

-- =====================================================================================================

--                              ADMIN TABLES FOR CHEMISTS AND PATIENTS

-- ====================================================================================================


CREATE TABLE IF NOT EXISTS admin_login (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin',
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Auto insert
INSERT INTO admin_login (username, email, password)
SELECT 'admin01', 'admin@example.com', '123'
WHERE NOT EXISTS (
  SELECT 1 FROM admin_login WHERE username = 'admin01'
);



SET FOREIGN_KEY_CHECKS = 1;
