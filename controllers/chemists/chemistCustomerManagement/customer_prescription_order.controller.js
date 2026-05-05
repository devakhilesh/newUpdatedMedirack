const db = require("../../../config/db");
const {
  extractMedicinesFromPrescription,
} = require("../../../ocr-prescription/ocr_ai");

//==================== chemist customer all prescriptions ===========
 
exports.getAllPrescriptionsByCustomerId = async (req, res) => {
  try {
    const chemistId = req.chemist?.id;
    const storeId = req.chemist?.store_id;
    const customerId = Number(req.params.customer_id);

    if (!chemistId || !storeId || !customerId) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    const [rows] = await db.query(
      `SELECT 
        id,
        prescription_file,
        status,
        created_at
       FROM prescriptions
       WHERE chemist_id = ?
       AND store_id = ?
       AND customer_id = ?
       ORDER BY id DESC`,
      [chemistId, storeId, customerId],
    );

    return res.status(200).json({
      status: true,
      count: rows.length,
      prescriptions: rows,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//==================== get single Prescription =======================

exports.getSinglePrescriptionsByPrescriptionId = async (req, res) => {
  try {
    const chemistId = req.chemist?.id;
    const storeId = req.chemist?.store_id;
    const prescriptionId = Number(req.params.prescription_id);

    if (!chemistId || !storeId || !prescriptionId) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    const [rows] = await db.query(
      `SELECT 
        id,
        prescription_file,
        status,
        created_at
       FROM prescriptions
       WHERE id = ?
       AND chemist_id = ?
       AND store_id = ?
       LIMIT 1`,
      [prescriptionId, chemistId, storeId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Prescription not found",
      });
    }

    return res.status(200).json({
      status: true,
      prescription: rows[0],
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

// ================== updae prescription status Pending =========

exports.updatePrescriptionsStatus = async (req, res) => {
  try {
    const chemistId = req.chemist?.id;
    const storeId = req.chemist?.store_id;
    const prescriptionId = Number(req.params.prescription_id);

    const { status, description } = req.body;

    //  Validate required fields
    if (!chemistId || !storeId || !prescriptionId || !status) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    //  Allowed status values
    const allowedStatus = [
      "sent",
      "approved",
      "rejected",
      "reupload_requested",
      "completed",
    ];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        status: false,
        message: "Invalid status value",
      });
    }

    //  Check prescription exists
    const [rows] = await db.query(
      `SELECT id FROM prescriptions 
       WHERE id = ? AND chemist_id = ? AND store_id = ? LIMIT 1`,
      [prescriptionId, chemistId, storeId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Prescription not found",
      });
    }

    // ✏️ Update status
    await db.query(
      `UPDATE prescriptions 
       SET status = ?, description = COALESCE(?, description)
       WHERE id = ?`,
      [status, description || null, prescriptionId],
    );

    return res.status(200).json({
      status: true,
      message: "Prescription status updated successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================= get order by ==========================

exports.getChemistOrderByPrescription = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const prescription_id = req.params.prescription_id;

    if (!chemist_id) {
      return res.status(400).json({
        success: false,
        message: "Chemist not authenticated",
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
      AND o.chemist_id = ?`,
      [prescription_id, chemist_id],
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

//=================== AI  OCR ==========================================

exports.scanPrescriptionOCR = async (req, res) => {
  try {
    const chemistId = req.chemist?.id;
    const storeId = req.chemist?.store_id;
    const prescriptionId = Number(req.params.prescription_id);

    if (!chemistId || !storeId || !prescriptionId) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    //  Get prescription file from DB
    const [rows] = await db.query(
      `SELECT prescription_file 
       FROM prescriptions
       WHERE id = ?
       AND chemist_id = ?
       AND store_id = ?
       LIMIT 1`,
      [prescriptionId, chemistId, storeId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Prescription not found",
      });
    }

    const imageUrl = rows[0].prescription_file;

    if (!imageUrl) {
      return res.status(400).json({
        status: false,
        message: "Prescription file not available",
      });
    }

    //  OCR CALL
    const ocrResult = await extractMedicinesFromPrescription(imageUrl);

    //  Response
    return res.status(200).json({
      status: true,
      message: "Prescription scanned successfully",
      prescription_id: prescriptionId,
      image_url: imageUrl,
      data: ocrResult,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
