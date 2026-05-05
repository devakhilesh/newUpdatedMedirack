const db = require("../../config/db");
const {
  isNonEmptyString,
  isValidMobile,
  isValidPincode,
  isValidBoolLike,
  normalize,
} = require("../../validations/validation");

// ============================
// Add Address
// ============================
exports.addAddress = async (req, res) => {
  try {
    const customer_id = req.customer.id;

    if (!customer_id) {
      return res.status(400).json({
        success: false,
        message: "customer_id is required",
      });
    }

    let {
      label,
      name,
      mobile,
      address_line1,
      address_line2,
      landmark,
      city,
      state,
      pincode,
      is_default,
    } = req.body;

    // ============================
    // Normalize inputs
    // ============================
    label = normalize(label);
    name = normalize(name);
    mobile = normalize(mobile);
    address_line1 = normalize(address_line1);
    address_line2 = normalize(address_line2);
    landmark = normalize(landmark);
    city = normalize(city);
    state = normalize(state);
    pincode = normalize(pincode);

    // ============================
    // Required validations
    // ============================
    if (!isNonEmptyString(address_line1)) {
      return res.status(400).json({
        success: false,
        message: "address_line1 is required",
      });
    }

    if (!isNonEmptyString(city)) {
      return res.status(400).json({
        success: false,
        message: "city is required",
      });
    }

    if (!isNonEmptyString(state)) {
      return res.status(400).json({
        success: false,
        message: "state is required",
      });
    }

    if (!isValidPincode(pincode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pincode",
      });
    }

    // ============================
    // Optional validations
    // ============================
    if (name && !isNonEmptyString(name)) {
      return res.status(400).json({
        success: false,
        message: "Invalid name",
      });
    }

    if (mobile && !isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number",
      });
    }

    // ============================
    // Label validation
    // ============================
    const validLabels = ["home", "work", "office", "hotel", "other"];

    if (label && !validLabels.includes(label)) {
      return res.status(400).json({
        success: false,
        message: `Invalid label. Allowed: ${validLabels.join(", ")}`,
      });
    }

    // ============================
    // is_default validation
    // ============================
    let isDefaultNormalized = null;

    if (is_default !== undefined) {
      if (!isValidBoolLike(is_default)) {
        return res.status(400).json({
          success: false,
          message: "Invalid is_default value",
        });
      }

      isDefaultNormalized =
        is_default === true || is_default === 1 || is_default === "1" ? 1 : 0;
    }

    // ============================
    // Check existing addresses
    // ============================
    const [[countRow]] = await db.query(
      `SELECT COUNT(*) as total FROM customer_addresses WHERE customer_id = ?`,
      [customer_id],
    );

    let finalIsDefault = 0;

    if (countRow.total === 0) {
      finalIsDefault = 1;
    } else if (isDefaultNormalized === 1) {
      await db.query(
        `UPDATE customer_addresses 
         SET is_default = 0 
         WHERE customer_id = ?`,
        [customer_id],
      );
      finalIsDefault = 1;
    }

    // ============================
    // Insert
    // ============================
    const [result] = await db.query(
      `INSERT INTO customer_addresses 
      (customer_id, label, name, mobile, address_line1, address_line2, landmark, city, state, pincode, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        customer_id,
        label || "home",
        name || null,
        mobile || null,
        address_line1,
        address_line2 || null,
        landmark || null,
        city,
        state,
        pincode,
        finalIsDefault,
      ],
    );

    res.json({
      success: true,
      message: "Address added",
      id: result.insertId,
      is_default: finalIsDefault,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ============================
// Get All Addresses (by customer)
// ============================
exports.getAllAddresses = async (req, res) => {
  try {
    const customer_id = req.customer.id;

    const [data] = await db.query(
      `SELECT * FROM customer_addresses 
       WHERE customer_id = ?
       ORDER BY is_default DESC, id DESC`,
      [customer_id],
    );

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ============================
// Get Single Address
// ============================
exports.getSingleAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const [[data]] = await db.query(
      `SELECT * FROM customer_addresses WHERE id = ?`,
      [id],
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ============================
// Update Address (Partial)
// ============================

exports.updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    //   remove is_default from update
    if (updates.hasOwnProperty("is_default")) {
      delete updates.is_default;
    }

    // check exists
    const [[row]] = await db.query(
      `SELECT id FROM customer_addresses WHERE id = ?`,
      [id],
    );

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const allowedFields = [
      "label",
      "name",
      "mobile",
      "address_line1",
      "address_line2",
      "landmark",
      "city",
      "state",
      "pincode",
    ];

    const fields = [];
    const values = [];

    for (let key in updates) {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update",
      });
    }

    values.push(id);

    await db.query(
      `UPDATE customer_addresses 
       SET ${fields.join(", ")} 
       WHERE id = ?`,
      values,
    );

    res.json({
      success: true,
      message: "Address updated",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

//==========================
//    Default Address button
//==========================

exports.setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const customer_id = req.customer.id;

    // ============================
    // Check address exists
    // ============================
    const [[current]] = await db.query(
      `SELECT id, is_default FROM customer_addresses 
       WHERE id = ? AND customer_id = ?`,
      [id, customer_id],
    );

    if (!current) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    // ============================
    // If already default → silently skip
    // ============================
    if (current.is_default === 1) {
      return res.json({
        success: true,
        message: "Already default",
      });
    }

    // ============================
    // Reset all to 0
    // ============================
    await db.query(
      `UPDATE customer_addresses 
       SET is_default = 0 
       WHERE customer_id = ?`,
      [customer_id],
    );

    // ============================
    // Set selected as default
    // ============================
    await db.query(
      `UPDATE customer_addresses 
       SET is_default = 1 
       WHERE id = ?`,
      [id],
    );

    res.json({
      success: true,
      message: "Default address updated",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ============================
// Delete Address  ye baad me krunga default
// ============================
// exports.deleteAddress = async (req, res) => {
//   try {
//     const { id } = req.params;

//     await db.query(`DELETE FROM customer_addresses WHERE id = ?`, [id]);

//     res.json({
//       success: true,
//       message: "Address deleted",
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };
