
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




-- =====================================================================================================

--                              Customer Tables

-- ====================================================================================================


CREATE TABLE IF NOT EXISTS customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_unique_id VARCHAR(100) NULL,
  name VARCHAR(191),
  email VARCHAR(191) UNIQUE,
  google_id VARCHAR(100) UNIQUE,
  role ENUM('customer') DEFAULT 'customer',
  fcm_token VARCHAR(255) NULL,
  m_pin CHAR(4) DEFAULT NULL,
  is_mpin TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;



-- ==============================================
--               Customer Details Table
-- ==============================================


CREATE TABLE IF NOT EXISTS customer_details (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  customer_id INT UNSIGNED NULL,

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
 CONSTRAINT fk_customer_details_customer
  FOREIGN KEY (customer_id)
  REFERENCES customers(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_customer_id ON customer_details(customer_id);




-- ===========================================
--  CHEMIST CUSTOMER creation 
-- ===========================================


CREATE TABLE IF NOT EXISTS chemist_customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  chemist_id INT UNSIGNED NOT NULL,
  store_id VARCHAR(50) NOT NULL,

  customer_id INT UNSIGNED NULL,
  email VARCHAR(191) NOT NULL,

  customer_unique_id VARCHAR(100) NULL,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

UNIQUE KEY uniq_chemist_customer (chemist_id, store_id, email),

  CONSTRAINT fk_chemist_customers_chemist
  FOREIGN KEY (chemist_id)
  REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE,

  CONSTRAINT fk_chemist_customers_customer
  FOREIGN KEY (customer_id)
  REFERENCES customers(id)
  ON DELETE SET NULL
  ON UPDATE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_chemist ON chemist_customers(chemist_id);
-- CREATE INDEX idx_customer ON chemist_customers(customer_id);
-- CREATE INDEX idx_email ON chemist_customers(email);


-- =======================
--   customer address 
-- ======================


CREATE TABLE IF NOT EXISTS customer_addresses ( 
   id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
   customer_id INT UNSIGNED NOT NULL,

  label ENUM('home','work','office','hotel','other') DEFAULT 'home',

  name VARCHAR(100),
  mobile VARCHAR(20),

  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255),

  landmark VARCHAR(255) NULL,

  city VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10),

  is_default TINYINT(1) DEFAULT 0,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_customer_addresses_customer
  FOREIGN KEY (customer_id)
  REFERENCES customers(id)
  ON DELETE CASCADE
  ON UPDATE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_customer_address_customer ON customer_addresses(customer_id);





-- ===========================
--   prescriptions
-- ===========================


CREATE TABLE IF NOT EXISTS prescriptions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  -- Linking Fields
  store_id VARCHAR(50) NOT NULL,
  chemist_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  customer_unique_id VARCHAR(100),

  -- Prescription Info
  prescription_name VARCHAR(191),
  description TEXT,
  prescription_file VARCHAR(255), 

  status ENUM('sent','approved','rejected','reupload_requested','completed') DEFAULT 'sent',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_prescription (chemist_id, store_id, customer_unique_id, prescription_file),

  CONSTRAINT fk_prescription_chemist
  FOREIGN KEY (chemist_id) REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE,

  CONSTRAINT fk_prescription_customer
  FOREIGN KEY (customer_id) REFERENCES customers(id)
  ON DELETE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_prescription_chemist ON prescriptions(chemist_id);
-- CREATE INDEX idx_prescription_customer ON prescriptions(customer_id);
-- CREATE INDEX idx_prescription_store ON prescriptions(store_id);
-- CREATE INDEX idx_prescription_customer_unique ON prescriptions(customer_unique_id);




-- ============================
--        Orders
-- ============================



CREATE TABLE IF NOT EXISTS orders (

  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  prescription_id INT UNSIGNED NOT NULL,
  is_prescription_sent TINYINT(1) DEFAULT 0,
  store_id VARCHAR(50),
  chemist_id INT UNSIGNED,
  customer_id INT UNSIGNED,

  address_id INT UNSIGNED,

  order_id VARCHAR(50) UNIQUE,

  is_medicines_added TINYINT(1) DEFAULT 0,

  is_payment_confirmed TINYINT(1) DEFAULT 0,

  is_prepared TINYINT(1) DEFAULT 0,

  is_delivered ENUM(
  'pending',
  'delivered',
  'cancelled'
) DEFAULT 'pending',
 
  total_amount DECIMAL(10,2) DEFAULT 0,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

 UNIQUE KEY uniq_order_prescription (prescription_id),

  CONSTRAINT fk_order_prescription
  FOREIGN KEY (prescription_id) REFERENCES prescriptions(id)
  ON DELETE CASCADE,

  CONSTRAINT fk_orders_address
  FOREIGN KEY (address_id) REFERENCES customer_addresses(id)
  ON DELETE SET NULL,

  CONSTRAINT fk_order_chemist
  FOREIGN KEY (chemist_id) REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE,

  CONSTRAINT fk_order_customer
  FOREIGN KEY (customer_id) REFERENCES customers(id)
  ON DELETE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_order_customer ON orders(customer_id);
-- CREATE INDEX idx_order_chemist ON orders(chemist_id);
-- CREATE INDEX idx_order_store ON orders(store_id);
  




-- =========================
--   Order  Medicine 
-- =========================


CREATE TABLE IF NOT EXISTS order_medicines (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  --  Relation (Main link with orders)
  order_id INT UNSIGNED NOT NULL,

  --  Medicine Info
  medicine_name VARCHAR(191) NOT NULL,
  salt VARCHAR(191),
  dosage_form ENUM('Tablet','Capsule','Syrup','Injection','Cream','Drops','Other') DEFAULT 'Tablet',

  --  Pricing
  mrp DECIMAL(10,2) NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  discounted_price DECIMAL(10,2),
  discount_percent DECIMAL(5,2),
  amount_saved DECIMAL(10,2),

  --  Packaging
  tablets_per_strip INT,
  strips_per_box INT,
  unit_of_measurement ENUM('Tablet','Strip','Bottle','Piece') DEFAULT 'Tablet',
  packaging_type ENUM('Strip','Bottle','Box','Loose') DEFAULT 'Strip',

  --  Quantity
  order_quantity INT NOT NULL,

  --  Stock Snapshot (at order time)
  stock_quantity INT DEFAULT 0,
  availability ENUM('In Stock','Out of Stock') DEFAULT 'In Stock', 
  medicine_status ENUM('pending','in_progress','out_for_delivery','delivered','cancelled') NOT NULL DEFAULT 'pending',
  delivery_type ENUM('store_pickup','home_delivery') DEFAULT NULL,
  confirmed_by ENUM('chemist','customer') DEFAULT NULL,
  delivered_at DATETIME NULL,
  -- 🏷 Category
  drug_category VARCHAR(100),

  --  Backorder
  is_backorder TINYINT(1) DEFAULT 0,
  backorder_date DATE NULL,

  --  Refill
  next_refill_date DATE NULL,

  --  Extra
  note TEXT,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
   CONSTRAINT fk_order_medicine_order
  FOREIGN KEY (order_id) REFERENCES orders(id)
  ON DELETE CASCADE
) ENGINE=InnoDB;

-- CREATE INDEX idx_order_medicine_order ON order_medicines(order_id);
-- CREATE INDEX idx_order_medicine_name ON order_medicines(medicine_name);




-- ==============================
-- Payment details chemist order according 
-- ===============================

CREATE TABLE IF NOT EXISTS order_payments (

  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

  order_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  chemist_id INT UNSIGNED NOT NULL,

  --  Chemist sets this first
  upi_id VARCHAR(100),
  qr_code_url VARCHAR(255),

  --  Customer fills this
  amount DECIMAL(10,2),
  utr_id VARCHAR(100),
  payment_date DATE,
  payment_time TIME,
  payment_screenshot VARCHAR(255),

  --  Status Flow
  payment_status ENUM(
    'created',   -- chemist created QR
    'paid',      -- customer submitted
    'verified',  -- chemist approved
    'rejected'   -- chemist rejected
  ) DEFAULT 'created',

  --  Verification (Chemist side)
  verified_by INT UNSIGNED NULL,
  verified_at TIMESTAMP NULL,
  rejection_reason VARCHAR(255),

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

 UNIQUE KEY uniq_order (order_id),

  CONSTRAINT fk_order_payment
  FOREIGN KEY (order_id) REFERENCES orders(id)
  ON DELETE CASCADE,

  CONSTRAINT fk_order_payment_chemist
  FOREIGN KEY (chemist_id) REFERENCES chemist_shop_details(id)
  ON DELETE CASCADE,

  CONSTRAINT fk_payment_customer
  FOREIGN KEY (customer_id) REFERENCES customers(id)
  ON DELETE CASCADE
) ENGINE=InnoDB;



-- ================================================
--   logout token table chemist + customer + family----
-- ===============================================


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
