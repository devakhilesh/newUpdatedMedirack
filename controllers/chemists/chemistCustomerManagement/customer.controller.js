// const db = require("../../../config/db");
// const {
//   normalize,
//   isNonEmptyString,
//   isValidPincode,
//   isValidMobile,
// } = require("../../../validations/validation");

// //======================== Add Customer Details ==============================

// exports.addChemistCustomer = async (req, res) => {
//   try {
//     const chemistId = req.chemist.id;
//     const storeId = req.chemist.store_id;

//     if (!chemistId) {
//       return res
//         .status(400)
//         .json({ status: false, message: "Chemist not found" });
//     }
//     if (!storeId) {
//       return res
//         .status(400)
//         .json({ status: false, message: "store/shop id not found" });
//     }

//     let { email } = req.body;

//     if (!email) {
//       return res.status(400).json({
//         status: false,
//         message: "Email is required",
//       });
//     }

//     email = normalize(email);

//     email = email.toLowerCase();

//     // ==============================
//     //  Check if customer registered
//     // ==============================
//     const [customerRows] = await db.query(
//       `SELECT id, customer_unique_id
//        FROM customers
//        WHERE LOWER(email) = ?`,
//       [email],
//     );

//     let customerId = null;
//     let customerUniqueId = null;

//     if (customerRows.length > 0) {
//       customerId = customerRows[0].id;
//       customerUniqueId = customerRows[0].customer_unique_id;
//     }

//     // =========================
//     // Checking if already exists (same chemist + store + email)
//     // =========================
//     const [existing] = await db.query(
//       `SELECT id FROM chemist_customers
//        WHERE chemist_id = ? AND store_id = ? AND LOWER(email) = ?`,
//       [chemistId, storeId, email],
//     );

//     // =========================
//     //  INSERT CASE
//     // =========================
//     if (existing.length === 0) {
//       await db.query(
//         `INSERT INTO chemist_customers
//         (chemist_id, store_id, customer_id, email, customer_unique_id)
//         VALUES (?, ?, ?, ?, ?)`,
//         [chemistId, storeId, customerId, email, customerUniqueId],
//       );

//       return res.json({
//         status: true,
//         message: "Customer added successfully",
//       });
//     }

//     // =========================
//     //  UPDATE CASE (only if needed)
//     // =========================
//     await db.query(
//       `UPDATE chemist_customers
//        SET customer_id = ?, customer_unique_id = ?
//        WHERE chemist_id = ? AND store_id = ? AND LOWER(email) = ?
//        AND (
//           customer_id IS NULL
//           OR customer_id != ?
//           OR customer_unique_id IS NULL
//           OR customer_unique_id != ?
//        )`,
//       [
//         customerId,
//         customerUniqueId,
//         chemistId,
//         storeId,
//         email,
//         customerId,
//         customerUniqueId,
//       ],
//     );

//     return res.json({
//       status: true,
//       message: "Customer updated successfully",
//     });
//   } catch (err) {
//     console.error(err);
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };

// // ======================= genrate unique customer id =========================

// exports.generateUniqueCustomerId = async (req, res) => {

// }

// //======================== Get All Added Customer Details =====================

// exports.getCustomerDetails = async (req, res) => {
//   try {
//     const chemistId = req.chemist.id;
//     const storeId = req.chemist.store_id;

//     if (!chemistId || !storeId) {
//       return res.status(400).json({
//         status: false,
//         message: "Chemist or Store ID missing",
//       });
//     }

//     const [rows] = await db.query(
//       `SELECT
//         cc.id,
//         cc.email,
//         cc.customer_unique_id,
//         cc.store_id,

//         c.id AS customer_id,
//         c.name AS registered_name,

//         cd.customer_name,
//         cd.mobile_number,
//         cd.age,
//         cd.gender,
//         cd.address_line_1,
//         cd.address_line_2,
//         cd.city,
//         cd.country,
//         cd.pincode

//       FROM chemist_customers cc

//       LEFT JOIN customers c
//         ON cc.customer_id = c.id

//       LEFT JOIN chemist_customer_details cd
//         ON LOWER(cc.email) = LOWER(cd.email)

//       WHERE cc.chemist_id = ?
//       AND cc.store_id = ?

//       ORDER BY cc.id DESC`,
//       [chemistId, storeId],
//     );

//     return res.json({
//       status: true,
//       customers: rows,
//     });
//   } catch (err) {
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };

// //======================= Get Single Customer Details =====================

// exports.getSingleCustomerDetails = async (req, res) => {
//   try {
//     const chemistId = req.chemist.id;
//     const storeId = req.chemist.store_id;
//     const id = req.params.id;

//     if (!chemistId || !storeId || !id) {
//       return res.status(400).json({
//         status: false,
//         message: "Missing required fields",
//       });
//     }

//     const [rows] = await db.query(
//       `SELECT
//     cc.id,
//     cc.email,
//     cc.customer_unique_id,
//     cc.store_id,

//     c.id AS customer_id,
//     c.name AS registered_name,

//     cd.customer_name,
//     cd.mobile_number,
//     cd.age,
//     cd.gender,
//     cd.address_line_1,
//     cd.address_line_2,
//     cd.city,
//     cd.country,
//     cd.pincode

//   FROM chemist_customers cc

//   LEFT JOIN customers c
//     ON cc.customer_id = c.id

//   LEFT JOIN chemist_customer_details cd
//     ON LOWER(cc.email) = LOWER(cd.email)

//   WHERE cc.chemist_id = ?
//   AND cc.store_id = ?
//   AND cc.customer_id = ?`,
//       [chemistId, storeId, id],
//     );

//     if (rows.length === 0) {
//       return res.status(404).json({
//         status: false,
//         message: "Customer not found",
//       });
//     }

//     return res.json({
//       status: true,
//       customer: rows[0],
//     });
//   } catch (err) {
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };

const db = require("../../../config/db");

const {
  normalize,
  isNonEmptyString,
  isValidMobile,
  isValidPincode,
} = require("../../../validations/validation");

// ========================= ADD / UPDATE CUSTOMER =========================
//====================== Add / Update customer =====
exports.addOrUpdateChemistCustomer = async (req, res) => {
  try {
    const chemistId = req.chemist.id;
    const storeId = req.chemist.store_id;

    let data = req.body;

    // =========================
    // REQUIRED FIELDS
    // =========================
    const requiredFields = [
      "customer_name",
      "mobile_number",
      "gender",
      "age",
      "email",
      "address_line_1",
      "city",
      "country",
      "pincode",
    ];

    for (let field of requiredFields) {
      if (!data[field]) {
        return res.status(400).json({
          status: false,
          message: `${field} is required`,
        });
      }
    }

    // =========================
    // NORMALIZE
    // =========================
    for (const key in data) {
      if (typeof data[key] === "string") {
        data[key] = normalize(data[key]);
      }
    }

    const email = data.email.toLowerCase();

    // =========================
    // CHECK EXISTING
    // =========================
    const [existing] = await db.query(
      `SELECT id, customer_unique_id 
       FROM chemist_customer_details 
       WHERE LOWER(email) = ? AND chemist_id = ?`,
      [email, chemistId],
    );

    // =========================
    // 🆕 CREATE
    // =========================
    if (existing.length === 0) {
      const [result] = await db.query(
        `INSERT INTO chemist_customer_details 
        (chemist_id, email, customer_name, mobile_number, age, gender,
         address_line_1, address_line_2, city, country, pincode,
         store_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          chemistId,
          email,
          data.customer_name,
          data.mobile_number,
          data.age,
          data.gender,
          data.address_line_1,
          data.address_line_2 || null,
          data.city,
          data.country,
          data.pincode,
          storeId,
        ],
      );

      const insertedId = result.insertId;

      // ✅ SAFE UNIQUE ID
      const customerUniqueId = `CUST${String(insertedId).padStart(5, "0")}`;

      await db.query(
        `UPDATE chemist_customer_details 
         SET customer_unique_id = ?
         WHERE id = ?`,
        [customerUniqueId, insertedId],
      );

      return res.json({
        status: true,
        message: "Customer created successfully",
        customer_id: insertedId,
        chemist_id: chemistId,
        chemist_unique_id: storeId,
        customer_unique_id: customerUniqueId,
      });
    }

    // =========================
    // 🔁 UPDATE
    // =========================
    let customerUniqueId = existing[0].customer_unique_id;

    // ❗ अगर missing है → generate करो
    if (!customerUniqueId) {
      customerUniqueId = `CUST${String(existing[0].id).padStart(5, "0")}`;

      await db.query(
        `UPDATE chemist_customer_details 
         SET customer_unique_id = ?
         WHERE id = ?`,
        [customerUniqueId, existing[0].id],
      );
    }

    // update बाकी fields
    await db.query(
      `UPDATE chemist_customer_details SET
        customer_name = ?,
        mobile_number = ?,
        age = ?,
        gender = ?,
        address_line_1 = ?,
        address_line_2 = ?,
        city = ?,
        country = ?,
        pincode = ?
       WHERE id = ?`,
      [
        data.customer_name,
        data.mobile_number,
        data.age,
        data.gender,
        data.address_line_1,
        data.address_line_2 || null,
        data.city,
        data.country,
        data.pincode,
        existing[0].id,
      ],
    );

    return res.json({
      status: true,
      message: "Customer updated successfully",
      customer_id: existing[0].id,
      chemist_id: chemistId,
      chemist_unique_id: storeId,
      customer_unique_id: customerUniqueId,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

// ============= generate mesage =============

exports.generateCustomerMessage = async (req, res) => {
  try {
    const chemist_unique_id = req.chemist.store_id;

    const customer_unique_id = req.params.cust_uniq_id;

    if (!customer_unique_id || !chemist_unique_id) {
      return res.status(400).json({
        status: false,
        message: "customer_unique_id & chemist_unique_id required",
      });
    }

    const message = `
Hello 👋

Welcome to MediRack!

Download our Medical AI app:
https://play.google.com/store/apps/details?id=com.medirack.app

Your Login Details:
Customer ID: ${customer_unique_id}
Chemist ID: ${chemist_unique_id}

Paste IDs in the app to continue.

Stay healthy ❤️
    `;

    return res.json({
      status: true,
      message,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//==================== get All ===========

exports.getChemistCustomers = async (req, res) => {
  try {
    const chemistId = req.chemist.id;

    const [rows] = await db.query(
      `SELECT * FROM chemist_customer_details 
       WHERE chemist_id = ?
       ORDER BY id DESC`,
      [chemistId],
    );

    return res.json({
      status: true,
      customers: rows,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//============== get Single ================

exports.getSingleCustomerDetails = async (req, res) => {
  try {
    const chemistId = req.chemist.id;
    const customer_unique_id = req.params.customer_unique_id;

    if (!customer_unique_id || typeof customer_unique_id !== "string") {
      return res
        .status(400)
        .json({ status: false, message: "Invalid customer unique id" });
    }

    const [rows] = await db.query(
      `SELECT * FROM chemist_customer_details 
       WHERE chemist_id = ? AND customer_unique_id =?
       LIMIT=1`,
      [chemistId, customer_unique_id],
    );

    return res.json({
      status: true,
      customers: rows,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
