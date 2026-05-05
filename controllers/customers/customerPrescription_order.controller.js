const db = require("../../config/db");

const crypto = require("crypto");
const {
  validateAndUploadFile,
  allowedImageTypes,
} = require("../../utils/fileValidation");

function makeShortCode(length = 3) {
  return crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, length);
}

//======================== Upload Prescriptions =============

exports.uploadPrescription = async (req, res) => {
  try {
    const chemist_id = Number(req.params.chemist_id);
    const customer_id = req.customer?.id;
    const customer_unique_id = req.customer?.customer_unique_id || null;

    if (!customer_id) {
      return res.status(400).json({
        success: false,
        message: "Customer not authenticated",
      });
    }

    if (!Number.isInteger(chemist_id) || chemist_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid chemist_id is required",
      });
    }

    const body = req.body || {};

    let prescription_name = body.prescription_name || null;
    let description = body.description || null;

    const rawFile =
      req.files?.prescription_file || req.file || req.files?.file || null;

    if (!rawFile) {
      return res.status(400).json({
        success: false,
        message: "Prescription file is required",
      });
    }

    const chemistRows = await db.query(
      `SELECT id, store_id, status, is_active
       FROM chemist_shop_details
       WHERE id = ?
       LIMIT 1`,
      [chemist_id],
    );

    const chemist = chemistRows?.[0]?.[0];

    if (!chemist) {
      return res.status(404).json({
        success: false,
        message: "Chemist not found",
      });
    }

    if (chemist.status !== "approved" || Number(chemist.is_active) !== 1) {
      return res.status(400).json({
        success: false,
        message: "Chemist is not active or not approved",
      });
    }

    const addressRows = await db.query(
      `SELECT id
       FROM customer_addresses
       WHERE customer_id = ? AND is_default = 1
       ORDER BY id DESC
       LIMIT 1`,
      [customer_id],
    );

    const address = addressRows?.[0]?.[0];

    if (!address) {
      return res.status(400).json({
        success: false,
        message: "Please add and set one default address first",
      });
    }

    const uploadedFile = await validateAndUploadFile({
      file: rawFile,
      fieldName: "Prescription File",
      folder: "prescriptions",
      allowedTypes: allowedImageTypes,
    });

    if (uploadedFile?.status === false) {
      return res.status(400).json({
        success: false,
        message: uploadedFile.message,
      });
    }

    const prescription_file =
      typeof uploadedFile === "string"
        ? uploadedFile
        : uploadedFile?.file_url ||
          uploadedFile?.url ||
          uploadedFile?.path ||
          uploadedFile?.filePath ||
          uploadedFile?.location ||
          null;

    if (!prescription_file) {
      return res.status(500).json({
        success: false,
        message: "Prescription file path not returned by upload helper",
      });
    }

    const prescriptionInsert = await db.query(
      `INSERT INTO prescriptions
      (store_id, chemist_id, customer_id, customer_unique_id, prescription_name, description, prescription_file, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        chemist.store_id,
        chemist_id,
        customer_id,
        customer_unique_id,
        prescription_name || null,
        description || null,
        prescription_file,
        "sent",
      ],
    );

    const prescription_id = prescriptionInsert[0].insertId;

    const orderInsert = await db.query(
      `INSERT INTO orders
      (prescription_id, is_prescription_sent, store_id, chemist_id, customer_id, address_id, order_id, is_medicines_added, is_payment_confirmed, is_prepared, is_delivered, total_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        prescription_id,
        1,
        chemist.store_id,
        chemist_id,
        customer_id,
        address.id,
        null,
        0,
        0,
        0,
        "pending",
        0,
      ],
    );

    const orderPk = orderInsert[0].insertId;
    const finalOrderId = `RX${makeShortCode(3)}${String(orderPk).padStart(6, "0")}`;

    await db.query(
      `UPDATE orders
       SET order_id = ?
       WHERE id = ?`,
      [finalOrderId, orderPk],
    );

    return res.status(201).json({
      success: true,
      message: "Prescription uploaded and order created successfully",
      data: {
        prescription: {
          id: prescription_id,
          store_id: chemist.store_id,
          chemist_id,
          customer_id,
          customer_unique_id,
          prescription_name: prescription_name || null,
          description: description || null,
          prescription_file,
          status: "sent",
        },
        order: {
          id: orderPk,
          order_id: finalOrderId,
          prescription_id,
          store_id: chemist.store_id,
          chemist_id,
          customer_id,
          address_id: address.id,
          is_prescription_sent: 1,
          is_medicines_added: 0,
          is_payment_confirmed: 0,
          is_prepared: 0,
          is_delivered: "pending",
          total_amount: 0,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =================== reUpload Prescription ===========

exports.reUploadPrescription = async (req, res) => {
  try {
    const customer_id = req.customer?.id;
    const prescription_id = req.params.id;

    if (!customer_id || !prescription_id) {
      return res.status(400).json({
        success: false,
        message: "customer_id and prescription_id required",
      });
    }

    const rawFile =
      req.files?.prescription_file || req.file || req.files?.file || null;

    if (!rawFile) {
      return res.status(400).json({
        success: false,
        message: "Prescription file is required",
      });
    }

    // ============================
    // Upload file
    // ============================
    const uploadedFile = await validateAndUploadFile({
      file: rawFile,
      fieldName: "Prescription File",
      folder: "prescriptions",
      allowedTypes: allowedImageTypes,
    });

    if (uploadedFile?.status === false) {
      return res.status(400).json({
        success: false,
        message: uploadedFile.message,
      });
    }

    const prescription_file =
      typeof uploadedFile === "string"
        ? uploadedFile
        : uploadedFile?.file_url ||
          uploadedFile?.url ||
          uploadedFile?.path ||
          uploadedFile?.filePath ||
          uploadedFile?.location ||
          null;

    if (!prescription_file) {
      return res.status(500).json({
        success: false,
        message: "File upload failed",
      });
    }

    // ============================
    //  prescription exists
    // ============================
    const [[existing]] = await db.query(
      `SELECT id FROM prescriptions 
       WHERE id = ? AND customer_id = ?`,
      [prescription_id, customer_id],
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    // ============================
    // Update prescription
    // ============================
    await db.query(
      `UPDATE prescriptions 
       SET prescription_file = ?, status = ? 
       WHERE id = ? AND customer_id = ?`,
      [
        prescription_file,
        "sent", // reset after reupload
        prescription_id,
        customer_id,
      ],
    );

    return res.json({
      success: true,
      message: "Prescription re-uploaded successfully",
      data: {
        prescription_id,
        prescription_file,
        status: "sent",
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

//======================== Get Prescriptions for Particular chemist =============

exports.getAllPrescriptionsByChemist = async (req, res) => {
  try {
    const chemist_id = Number(req.params.chemist_id);
    const customer_id = req.customer?.id;

    if (!customer_id) {
      return res.status(400).json({
        success: false,
        message: "Customer not authenticated",
      });
    }

    if (!Number.isInteger(chemist_id) || chemist_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid chemist_id is required",
      });
    }

    const [rows] = await db.query(
      `SELECT 
        id,
        customer_id,
        chemist_id,
        store_id,
        prescription_file,
        status,
        created_at
       FROM prescriptions
       WHERE chemist_id = ? AND customer_id = ?
       ORDER BY id DESC`,
      [chemist_id, customer_id],
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ==================== get order by prescription =========
exports.getOrderByPrescription = async (req, res) => {
  try {
    const customer_id = req.customer?.id;
    const prescription_id = req.params.prescription_id;

    if (!customer_id) {
      return res.status(400).json({
        success: false,
        message: "Customer not authenticated",
      });
    }

    if (!prescription_id) {
      return res.status(400).json({
        success: false,
        message: "prescription_id is required",
      });
    }

    const [rows] = await db.query(
      `SELECT 
        o.id AS order_pk,
        o.order_id,
        o.is_prescription_sent,
        o.is_medicines_added,
        o.is_payment_confirmed,
        o.is_prepared,
        o.is_delivered,
        o.total_amount,

        p.id AS prescription_id,
        p.prescription_file,
        p.prescription_name,
        p.description,
        p.status AS prescription_status,

        a.id AS address_id,
        a.name,
        a.mobile,
        a.address_line1,
        a.address_line2,
        a.landmark,
        a.city,
        a.state,
        a.pincode

      FROM orders o
      INNER JOIN prescriptions p ON p.id = o.prescription_id
      LEFT JOIN customer_addresses a ON a.id = o.address_id

      WHERE o.prescription_id = ? 
      AND o.customer_id = ?`,
      [prescription_id, customer_id],
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const row = rows[0];

    // ============================
    // Format response
    // ============================
    const response = {
      id:row.order_pk,
      order_id: row.order_id,
      status: row.is_delivered,

      prescription: {
        id: row.prescription_id,
        file: row.prescription_file,
        name: row.prescription_name,
        description: row.description,
        status: row.prescription_status,
      },

      order_flags: {
        is_prescription_sent: row.is_prescription_sent,
        is_medicines_added: row.is_medicines_added,
        is_payment_confirmed: row.is_payment_confirmed,
        is_prepared: row.is_prepared,
      },

      payment: {
        status: row.is_payment_confirmed ? "success" : "pending",
        amount: row.total_amount,
      },

      address: row.address_id
        ? {
            id: row.address_id,
            name: row.name,
            mobile: row.mobile,
            address_line1: row.address_line1,
            address_line2: row.address_line2,
            landmark: row.landmark,
            city: row.city,
            state: row.state,
            pincode: row.pincode,
          }
        : null,
    };

    return res.json({
      success: true,
      data: response,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

//================= change address of and order ======

exports.changeAddressOnOrder = async (req, res) => {
  try {
    const address_id = Number(req.params.address_id);
    const order_id = req.params.order_id;
    const customer_id = req.customer?.id;

    if (!customer_id) {
      return res.status(400).json({
        success: false,
        message: "Customer not authenticated",
      });
    }

    if (!address_id || !order_id) {
      return res.status(400).json({
        success: false,
        message: "address_id and order_id are required",
      });
    }

    // ============================
    //  order belongs to customer
    // ============================
    const [[order]] = await db.query(
      `SELECT id, is_delivered 
       FROM orders 
       WHERE id = ? AND customer_id = ?`,
      [order_id, customer_id],
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    //   if delivered
    if (order.is_delivered === "delivered") {
      return res.status(400).json({
        success: false,
        message: "Cannot change address after delivery",
      });
    }

    // ============================
    //  address belongs to customer
    // ============================
    const [[address]] = await db.query(
      `SELECT id FROM customer_addresses 
       WHERE id = ? AND customer_id = ?`,
      [address_id, customer_id],
    );

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    // ============================
    // Update address
    // ============================
    await db.query(
      `UPDATE orders 
       SET address_id = ? 
       WHERE id = ? AND customer_id = ?`,
      [address_id, order_id, customer_id],
    );

    return res.json({
      success: true,
      message: "Order address updated successfully",
      data: {
        order_id,
        address_id,
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
  