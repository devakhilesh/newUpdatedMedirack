const db = require("../../config/db");
const {
  normalize,
  isNonEmptyString,
  isValidMobile,
  isValidPincode,
} = require("../../validations/validation");



//================= connect to customer ======

exports.connectCustomer = async (req, res) => {
  try {
    const { chemist_unique_id } = req.body;

    const email = req.customer?.email?.toLowerCase().trim();

    if (!chemist_unique_id) {
      return res.status(400).json({
        status: false,
        message: "chemist_unique_id is required",
      });
    }

    if (!email) {
      return res.status(400).json({
        status: false,
        message: "Customer email missing",
      });
    }

    // 🔹 get chemist
    const [chemistRow] = await db.query(
      `SELECT id FROM chemist_shop_details WHERE store_id = ?`,
      [chemist_unique_id]
    );

    if (chemistRow.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Invalid chemist",
      });
    }

    const chemistId = chemistRow[0].id;

    // =========================
    // 🔹 CHECK EXISTING (EMAIL BASED)
    // =========================
    let [rows] = await db.query(
      `SELECT * FROM chemist_customer_details
       WHERE chemist_id = ? AND LOWER(email) = ?`,
      [chemistId, email]
    );

    // =========================
    // ❌ NOT FOUND → CREATE
    // =========================
    if (rows.length === 0) {
      const [result] = await db.query(
        `INSERT INTO chemist_customer_details 
        (chemist_id, email, store_id)
        VALUES (?, ?, ?)`,
        [chemistId, email, chemist_unique_id]
      );

      const insertedId = result.insertId;

      const customerUniqueId = `CUST${String(insertedId).padStart(5, "0")}`;

      await db.query(
        `UPDATE chemist_customer_details
         SET customer_unique_id = ?
         WHERE id = ?`,
        [customerUniqueId, insertedId]
      );

      return res.json({
        status: true,
        is_new: true,
        message: "Customer connected & created",
        customer_id: insertedId,
        chemist_id: chemistId,
        chemist_unique_id,
        customer_unique_id: customerUniqueId,
      });
    }

    // =========================
    // ✅ EXISTING CUSTOMER
    // =========================
    let customer = rows[0];

    // ❗ अगर unique id missing है → generate करो
    if (!customer.customer_unique_id) {
      const newCustomerId = `CUST${String(customer.id).padStart(5, "0")}`;

      await db.query(
        `UPDATE chemist_customer_details
         SET customer_unique_id = ?
         WHERE id = ?`,
        [newCustomerId, customer.id]
      );

      customer.customer_unique_id = newCustomerId;
    }

    return res.json({
      status: true,
      is_new: false,
      message: "Customer found",
      customer,
    });

  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================ update details ==========

exports.completeCustomerProfile = async (req, res) => {
  try {
    const {
      chemist_unique_id,
      customer_unique_id,
      customer_name,
      mobile_number,
      age,
      gender,
      address_line_1,
      address_line_2,
      city,
      country,
      pincode,
    } = req.body;

    if (!chemist_unique_id || !customer_unique_id) {
      return res.status(400).json({
        status: false,
        message: "chemist_unique_id & customer_unique_id required",
      });
    }

    // 🔹 find customer
    const [rows] = await db.query(
      `SELECT id FROM chemist_customer_details
       WHERE store_id = ? AND customer_unique_id = ?`,
      [chemist_unique_id, customer_unique_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Customer not found",
      });
    }

    const id = rows[0].id;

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
        customer_name,
        mobile_number,
        age,
        gender,
        address_line_1,
        address_line_2 || null,
        city,
        country,
        pincode,
        id,
      ]
    );

    return res.json({
      status: true,
      message: "Profile completed successfully",
    });

  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};



//======================== Add Customer Details =====================

exports.addOrUpdateCustomerDetails = async (req, res) => {
  try {
    const customerId = req.customer.id;
    const email = req.customer.email.toLowerCase().trim();

    let data = req.body;

    // normalize
    for (const key in data) {
      if (typeof data[key] === "string") {
        data[key] = normalize(data[key]);
      }
    }

    // =========================
    // REQUIRED VALIDATION 🔥
    // =========================

    const requiredFields = [
      "customer_name",
      "mobile_number",
      "age",
      "gender",
      "address_line_1",
      "city",
      "country",
      "pincode",
    ];

    for (const field of requiredFields) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ""
      ) {
        return res.status(400).json({
          status: false,
          message: `${field} is required`,
        });
      }
    }

    // =========================
    // FIELD VALIDATIONS
    // =========================

    if (!isNonEmptyString(data.customer_name)) {
      return res.status(400).json({
        status: false,
        message: "Invalid customer name",
      });
    }

    if (!isValidMobile(data.mobile_number)) {
      return res.status(400).json({
        status: false,
        message: "Invalid mobile number",
      });
    }

    if (!isValidPincode(data.pincode)) {
      return res.status(400).json({
        status: false,
        message: "Invalid pincode",
      });
    }

    const age = Number(data.age);
    if (!Number.isInteger(age) || age <= 0 || age > 120) {
      return res.status(400).json({
        status: false,
        message: "Invalid age",
      });
    }

    const validGenders = ["male", "female", "other"];
    if (!validGenders.includes(data.gender.toLowerCase())) {
      return res.status(400).json({
        status: false,
        message: "Invalid gender",
      });
    }

    if (!isNonEmptyString(data.address_line_1)) {
      return res.status(400).json({
        status: false,
        message: "Invalid address_line_1",
      });
    }

    if (!isNonEmptyString(data.city)) {
      return res.status(400).json({
        status: false,
        message: "Invalid city",
      });
    }

    if (!isNonEmptyString(data.country)) {
      return res.status(400).json({
        status: false,
        message: "Invalid country",
      });
    }

    // =========================
    // CHECK existing
    // =========================
    const [existingRows] = await db.query(
      `SELECT * FROM customer_details WHERE LOWER(email) = ?`,
      [email]
    );

    // =========================
    // INSERT
    // =========================
    if (existingRows.length === 0) {
      await db.query(
        `INSERT INTO customer_details 
        (customer_id, email, customer_name, mobile_number, age, gender, address_line_1, address_line_2, city, country, pincode, is_profile_completed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          customerId,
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
          1, // always complete
        ]
      );

      return res.json({
        status: true,
        message: "Customer details created",
      });
    }

    // =========================
    // UPDATE (FULL UPDATE REQUIRED)
    // =========================

    await db.query(
      `UPDATE customer_details SET
        customer_name = ?,
        mobile_number = ?,
        age = ?,
        gender = ?,
        address_line_1 = ?,
        address_line_2 = ?,
        city = ?,
        country = ?,
        pincode = ?,
        is_profile_completed = 1
       WHERE LOWER(email) = ?`,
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
        email,
      ]
    );

    return res.json({
      status: true,
      message: "Customer details updated successfully",
    });

  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== Get All Added Customer Details =====================

exports.getMyCustomerDetails = async (req, res) => {
  try {
    const chemistUniqueId = req.body.chemist_unique_id;
    const customer_unique_id = req.body.customer_unique_id;

    const [rows] = await db.query(
      `SELECT 
        customer_id,
        email,
        customer_name,
        mobile_number,
        age,
        gender,
        address_line_1,
        address_line_2,
        city,
        country,
        pincode,
        store_id,
        customer_unique_id
        FROM chemist_customer_details
       WHERE customer_unique_id = ? AND store_id = ?`,
      [customer_unique_id,chemistUniqueId],
    );

if(rows.length == 0){
  return res.status(400).json({status:false , message:"Not data found initiate creation"})
}

    return res.status(200).json({
      status: true,
      customer: { customer_unique_id, ...rows[0] } || null,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

// //========================== update customer details ======================

// exports.updateCustomerDetails = async (req, res) => {
//   try {
//     const email = req.customer.email.toLowerCase();
//     let data = req.body;

//     for (const key in data) {
//       if (typeof data[key] === "string") {
//         data[key] = normalize(data[key]);
//       }
//     }

//     const fields = [];
//     const values = [];

//     for (const key in data) {
//       fields.push(`${key} = ?`);
//       values.push(data[key]);
//     }

//     if (fields.length === 0) {
//       return res.status(400).json({
//         status: false,
//         message: "No fields provided",
//       });
//     }

//     values.push(email);

//     await db.query(
//       `UPDATE customer_details
//        SET ${fields.join(", ")}
//        WHERE LOWER(email) = ?`,
//       values
//     );

//     return res.json({
//       status: true,
//       message: "Customer updated successfully",
//     });

//   } catch (err) {
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };


// =============find chemist by storeid / qr scan latter will implement ====

exports.findChemistStoreId = async (req, res) => {
  try {
    const store_id = req.params.store_id;
    const customerId = req.customer.id;
    const email = req.customer.email.toLowerCase().trim();
    const customerUniqueId = req.customer.customer_unique_id || null;

    if (!store_id) {
      return res.status(400).json({
        status: false,
        message: "StoreId is required",
      });
    }

    // =========================
    //  Find chemist
    // =========================
    const [rows] = await db.query(
      `SELECT id, status 
       FROM chemist_shop_details
       WHERE store_id = ?
       LIMIT 1`,
      [store_id],
    );

    const chemist = rows[0];

    if (!chemist || chemist.status !== "approved") {
      return res.status(404).json({
        status: false,
        message: "Chemist profile not found",
      });
    }

    const chemistId = chemist.id;

    // =========================
    //  Insert if not exists
    // =========================
    await db.query(
      `INSERT INTO chemist_customers
       (chemist_id, store_id, customer_id, email, customer_unique_id)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         customer_id = IF(
           customer_id IS NULL OR customer_id <> VALUES(customer_id),
           VALUES(customer_id),
           customer_id
         ),
         customer_unique_id = IF(
           customer_unique_id IS NULL OR customer_unique_id <> VALUES(customer_unique_id),
           VALUES(customer_unique_id),
           customer_unique_id
         )`,
      [chemistId, store_id, customerId, email, customerUniqueId],
    );

    // =========================
    //  Fetch joined data (confirmed mapping)
    // =========================
    const [chemistDetails] = await db.query(
      `SELECT 
        cc.id,
        cc.customer_id,
        cc.customer_unique_id,
        cc.email AS customer_email,

        csd.id AS chemist_id,
        csd.owner_name AS chemist_name,
        csd.email,
        csd.role,
        csd.mobile,
        csd.store_name,
        csd.shop_type,
        csd.store_id,
        csd.address_1,
        csd.address_2,
        csd.city,
        csd.country,
        csd.pincode,
        csd.status

      FROM chemist_customers cc

      INNER JOIN chemist_shop_details csd
        ON cc.chemist_id = csd.id

      WHERE cc.chemist_id = ?
      AND cc.store_id = ?
      AND LOWER(cc.email) = ?

      LIMIT 1`,
      [chemistId, store_id, email],
    );

    if (chemistDetails.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Chemist not linked with customer",
      });
    }

    return res.json({
      status: true,
      message: "Chemist fetched successfully",
      chemist: chemistDetails[0],
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
