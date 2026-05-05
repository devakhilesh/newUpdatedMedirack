const db = require("../../config/db");

const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";
//========================= Google Login Callback =====================
      
// exports.customerGoogleCallback = async (req, res) => {
//   try {
//     const user = req.user;

//     if (!user) {
//       return res.status(400).json({
//         status: false,
//         message: "User not found",
//       });
//     }

// // fetch customer by id

// //auto generate logic customer uniqueId RX + 2 random String + id

// // find chemist_customer by email update many with this if find any or many else move

//     const token = jwt.sign(
//       {
//         id: user.id,
//         role: "customer",
//         email: user.email,
//       },
//       process.env.JWT_SECRET,
//       { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
//     );

//     return res.json({
//       status: true,
//       message: "Customer login successful",
//       token,
//       user,
//       is_mpin: user.is_mpin === 1,
//     });
//   } catch (err) {
//     console.error("Customer Login Error:", err);

//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };

exports.customerGoogleCallback = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(400).json({
        status: false,
        message: "User not found",
      });
    }

    let customerId = user.id;
    let email = user.email.toLowerCase();

    // =========================
    //  Get customer from DB
    // =========================
    const [customerRows] = await db.query(
      `SELECT id, customer_unique_id FROM customers WHERE id = ?`,
      [customerId],
    );

    if (customerRows.length === 0) {
      return res.status(400).json({
        status: false,
        message: "Customer not found in DB",
      });
    }

    let customer_unique_id = customerRows[0].customer_unique_id;

    // =========================
    //  Generate unique ID if not exists
    // =========================
    if (!customer_unique_id) {
      const randomStr = Math.random()
        .toString(36)
        .substring(2, 4)
        .toUpperCase();
      customer_unique_id = `RX${randomStr}${customerId}`;

      await db.query(
        `UPDATE customers SET customer_unique_id = ? WHERE id = ?`,
        [customer_unique_id, customerId],
      );
    }

    // =========================
    //  Link with chemist_customers
    // =========================
    await db.query(
      `UPDATE chemist_customers 
   SET customer_id = ?, customer_unique_id = ?
   WHERE LOWER(email) = ?
   AND (
        customer_id IS NULL 
        OR customer_id != ?
        OR customer_unique_id IS NULL
        OR customer_unique_id != ?
   )`,
      [customerId, customer_unique_id, email, customerId, customer_unique_id],
    );

    // =========================
    //  sync customer_details
    // =========================
   await db.query(
  `INSERT INTO customer_details (email, customer_id)
   VALUES (?, ?)
   ON DUPLICATE KEY UPDATE
     customer_id = IF(
       customer_id IS NULL OR customer_id <> VALUES(customer_id),
       VALUES(customer_id),
       customer_id
     )`,
  [email, customerId]
);
    // =========================
    // 5. Generate token
    // =========================
    const token = jwt.sign(
      {
        id: customerId,
        role: "customer",
        email: email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
    );

    return res.json({
      status: true,
      message: "Customer login successful",
      token,
      user: {
        ...user,
        customer_unique_id,
      },
      is_mpin: user.is_mpin === 1,
    });
  } catch (err) {
    console.error("Customer Login Error:", err);

    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== Set MPIN =====================

exports.setMpin = async (req, res) => {
  try {
    const { mpin } = req.body;
    const userId = req.customer.id;

    if (!mpin) {
      return res.status(400).json({
        status: false,
        message: "MPIN is required",
      });
    }

    if (!/^\d{4}$/.test(mpin)) {
      return res.status(400).json({
        status: false,
        message: "MPIN must be 4 digits",
      });
    }

    await db.query(
      `UPDATE customers 
       SET m_pin = ?, is_mpin = 1 
       WHERE id = ?`,
      [mpin, userId],
    );

    res.json({
      status: true,
      message: "MPIN set successfully",
    });
  } catch (err) {
    res.status(500).json({ status: false, message: err.message });
  }
};

// ========================= change mpin =====================

exports.changeMpin = async (req, res) => {
  try {
    const { oldMpin, newMpin } = req.body;
    const userId = req.customer.id;
    const m_pin = req.customer.m_pin;

    if (!oldMpin || !newMpin) {
      return res.status(400).json({
        status: false,
        message: "Old MPIN and New MPIN are required",
      });
    }

    if (!/^\d{4}$/.test(newMpin)) {
      return res.status(400).json({
        status: false,
        message: "New MPIN must be 4 digits",
      });
    }

    const currentMpin = m_pin;
    if (currentMpin.toString() !== oldMpin.toString()) {
      return res.status(400).json({
        status: false,
        message: "Old MPIN is incorrect",
      });
    }

    await db.query(
      `UPDATE customers 
       SET m_pin = ? 
       WHERE id = ?`,
      [newMpin, userId],
    );

    res.json({
      status: true,
      message: "MPIN changed successfully",
    });
  } catch (err) {
    res.status(500).json({ status: false, message: err.message });
  }
};

//======================= check incorrect mpin not allow ========

exports.checkMpin = async (req, res) => {
  try {
    const { mpin } = req.body;
    const userId = req.customer.id;
    const m_pin = req.customer.m_pin;

    if (!m_pin) {
      return res.status(400).json({
        status: false,
        message: "MPIN not set. Please set an MPIN first.",
      });
    }

    if (m_pin.toString() !== mpin.toString()) {
      return res.status(400).json({
        status: false,
        message: "Incorrect MPIN",
      });
    }
    res.json({
      status: true,
      message: "MPIN is correct",
    });
  } catch (err) {
    res.status(500).json({ status: false, message: err.message });
  }
};

//======================= forgot mpin  will logout too =====================

exports.forgotMpin = async (req, res) => {
  try {
    const email = req.customer.email;

    const [rows] = await db.query(`SELECT id FROM customers WHERE email = ?`, [
      email,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Email not found",
      });
    }
    const userId = rows[0].id;

    await db.query(
      `UPDATE customers
            SET m_pin = NULL, is_mpin = 0
            WHERE id = ?`,
      [userId],
    );

    //== logout blaclist token ===

    const token = req.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Authorization token required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    let expiresAt;

    if (decoded.exp) {
      //  normal case
      expiresAt = new Date(decoded.exp * 1000);
    } else {
      //  fallback (manual expiry 24h)
      expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    await db.query(
      `INSERT INTO blacklist_tokens (user_id, role, token, expires_at)
   VALUES (?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE
   token = VALUES(token),
   expires_at = VALUES(expires_at),
   role = VALUES(role),
   created_at = CURRENT_TIMESTAMP`,
      [userId, decoded.role, token, expiresAt],
    );

    res.json({
      status: true,
      message:
        "MPIN reset successfully. Please set a new MPIN after logging in.",
    });
  } catch (err) {
    res.status(500).json({ status: false, message: err.message });
  }
};

//====================== Logout customer ==========

exports.logoutCustomer = async (req, res) => {
  try {
    const token = req.token;
    const userId = req.customer.id;
    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Authorization token required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    let expiresAt;

    if (decoded.exp) {
      //  normal case
      expiresAt = new Date(decoded.exp * 1000);
    } else {
      //  fallback (manual expiry 24h)
      expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    await db.query(
      `INSERT INTO blacklist_tokens (user_id, role, token, expires_at)
   VALUES (?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE
   token = VALUES(token),
   expires_at = VALUES(expires_at),
   role = VALUES(role),
   created_at = CURRENT_TIMESTAMP`,
      [userId, decoded.role, token, expiresAt],
    );

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: error.message,
    });
  }
};
