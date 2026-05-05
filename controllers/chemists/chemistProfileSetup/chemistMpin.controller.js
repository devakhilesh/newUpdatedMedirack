const db = require("../../../config/db");

const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";

// ========================= SET MPIN =========================

exports.setMpinChemist = async (req, res) => {
  try {
    const { mpin } = req.body;
    const chemistId = req.chemist.id;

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
      `UPDATE chemist_shop_details 
       SET m_pin = ?, is_mpin = 1 
       WHERE id = ?`,
      [mpin, chemistId],
    );

    return res.json({
      status: true,
      message: "MPIN set successfully",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

// ========================= CHANGE MPIN =========================

exports.changeMpinChemist = async (req, res) => {
  try {
    const { oldMpin, newMpin } = req.body;
    const chemistId = req.chemist.id;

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

    const [rows] = await db.query(
      `SELECT m_pin FROM chemist_shop_details WHERE id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Chemist not found",
      });
    }

    const currentMpin = rows[0].m_pin;

    if (!currentMpin || currentMpin.toString() !== oldMpin.toString()) {
      return res.status(400).json({
        status: false,
        message: "Old MPIN is incorrect",
      });
    }

    await db.query(
      `UPDATE chemist_shop_details 
       SET m_pin = ? 
       WHERE id = ?`,
      [newMpin, chemistId],
    );

    return res.json({
      status: true,
      message: "MPIN changed successfully",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

// ========================= CHECK MPIN =========================

exports.checkMpinChemist = async (req, res) => {
  try {
    const { mpin } = req.body;
    const chemistId = req.chemist.id;

    const [rows] = await db.query(
      `SELECT m_pin FROM chemist_shop_details WHERE id = ?`,
      [chemistId],
    );

    if (rows.length === 0 || !rows[0].m_pin) {
      return res.status(400).json({
        status: false,
        message: "MPIN not set. Please set MPIN first",
      });
    }

    if (rows[0].m_pin.toString() !== mpin.toString()) {
      return res.status(400).json({
        status: false,
        message: "Incorrect MPIN",
      });
    }

    return res.json({
      status: true,
      message: "MPIN verified successfully",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

// ========================= FORGOT MPIN =========================

exports.forgotMpinChemist = async (req, res) => {
  try {
    const chemistId = req.chemist?.id;
    const token = req.token;

    if (!chemistId || !token) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized",
      });
    }

    //  verify token FIRST
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        status: false,
        message: "Invalid token",
      });
    }

    //  extra safety (optional but recommended)
    if (decoded.id !== chemistId) {
      return res.status(403).json({
        status: false,
        message: "Token mismatch",
      });
    }

    // =========================
    // RESET MPIN
    // =========================
    await db.query(
      `UPDATE chemist_shop_details
       SET m_pin = NULL, is_mpin = 0
       WHERE id = ?`,
      [chemistId],
    );

    // =========================
    // BLACKLIST TOKEN (LOGOUT)
    // =========================
    const expiresAt = decoded.exp
      ? new Date(decoded.exp * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db.query(
      `INSERT INTO blacklist_tokens (user_id, role, token, expires_at)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         token = VALUES(token),
         expires_at = VALUES(expires_at),
         role = VALUES(role),
         created_at = CURRENT_TIMESTAMP`,
      [chemistId, decoded.role, token, expiresAt],
    );

    return res.json({
      status: true,
      message: "MPIN reset successfully. Please login again.",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
