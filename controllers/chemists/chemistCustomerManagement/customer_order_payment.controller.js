const db = require("../../../config/db");
const {
  allowedImageTypes,
  validateAndUploadFile,
} = require("../../../utils/fileValidation");

//==================== chemist payment details qr ===============

exports.setChemistPayment = async (req, res) => {
  try {
    const chemist_id = req.chemist.id;
    const order_id = Number(req.params.order_id);
    const { upi_id } = req.body;

    const files = req.files;

    const qrUpload = await validateAndUploadFile({
      file: files?.qr_code_url,
      fieldName: "payment qr code",
      folder: "chemist_payment",
      allowedTypes: allowedImageTypes,
    });
    if (qrUpload.status === false) {
      return res.status(400).json({
        status: false,
        message: qrUpload.message,
      });
    }

    const qr_code_url = qrUpload || null;

    if (!order_id || (!upi_id && !qr_code_url)) {
      return res.status(400).json({
        status: false,
        message: "UPI or QR required",
      });
    }

    // Get order (IMPORTANT FIX)
    const [order] = await db.query(
      `SELECT customer_id FROM orders WHERE id = ? AND chemist_id = ? LIMIT 1`,
      [order_id, chemist_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found or unauthorized",
      });
    }

    const customer_id = order[0].customer_id;

    // Existing check
    const [existing] = await db.query(
      `SELECT payment_status FROM order_payments WHERE order_id = ?`,
      [order_id],
    );

    if (existing.length > 0) {
      if (["verified", "paid"].includes(existing[0].payment_status)) {
        return res.status(400).json({
          status: false,
          message: "Payment already verified/paid, cannot modify",
        });
      }

      //  Update
      await db.query(
        `UPDATE order_payments SET
          upi_id = COALESCE(?, upi_id),
          qr_code_url = COALESCE(?, qr_code_url),
          payment_status = 'created'
         WHERE order_id = ?`,
        [upi_id, qr_code_url, order_id],
      );

      return res.json({
        status: true,
        message: "QR updated successfully",
      });
    }

    //  Insert (FIX: include customer_id)
    await db.query(
      `INSERT INTO order_payments 
       (order_id, customer_id, chemist_id, upi_id, qr_code_url, payment_status)
       VALUES (?, ?, ?, ?, ?, 'created')`,
      [order_id, customer_id, chemist_id, upi_id, qr_code_url],
    );

    return res.json({
      status: true,
      message: "QR added successfully",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

//==================== get order payment chemist ========

exports.getOrderPayment = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const order_id = Number(req.params.order_id);

    if (!chemist_id || !order_id) {
      return res.status(400).json({
        status: false,
        message: "chemist_id and order_id required",
      });
    }

    //  Validate order ownership
    const [order] = await db.query(
      `SELECT id, customer_id, total_amount 
       FROM orders 
       WHERE id = ? AND chemist_id = ? LIMIT 1`,
      [order_id, chemist_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found or unauthorized",
      });
    }

    //  Get payment data
    const [payment] = await db.query(
      `SELECT 
        id,
        upi_id,
        qr_code_url,
        amount,
        utr_id,
        payment_date,
        payment_time,
        payment_screenshot,
        payment_status,
        rejection_reason,
        verified_at
       FROM order_payments
       WHERE order_id = ? LIMIT 1`,
      [order_id],
    );

    //  If no payment yet
    if (payment.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No payment created yet",
        data: {
          //   order_id,
          //   total_amount: order[0].total_amount,
          payment_status: "not_created",
          payment: null,
        },
      });
    }

    const p = payment[0];

    return res.status(200).json({
      status: true,
      data: {
        // order: {
        //   order_id,
        //   total_amount: order[0].total_amount,
        // },

        payment: {
          payment_id: p.id,

          // 🔹 Chemist data
          upi_id: p.upi_id,
          qr_code_url: p.qr_code_url,

          // 🔹 Customer data
          amount: p.amount,
          utr_id: p.utr_id,
          payment_date: p.payment_date,
          payment_time: p.payment_time,
          payment_screenshot: p.payment_screenshot,

          // 🔹 Status
          payment_status: p.payment_status,
          rejection_reason: p.rejection_reason,
          verified_at: p.verified_at,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//=============== chemist verify payment ==========

exports.verifyPayment = async (req, res) => {
  try {
    const chemist_id = req.chemist.id;
    const order_id = Number(req.params.order_id);

    const [payment] = await db.query(
      `SELECT payment_status, amount FROM order_payments WHERE order_id = ?`,
      [order_id],
    );

    if (payment.length === 0) {
      return res.status(404).json({ status: false, message: "Not found" });
    }

    if (payment[0].payment_status === "verified") {
      return res.status(400).json({
        status: false,
        message: "Already verified",
      });
    }

    await db.query(
      `UPDATE order_payments SET
        payment_status = 'verified',
        verified_by = ?,
        verified_at = NOW()
       WHERE order_id = ?`,
      [chemist_id, order_id],
    );

    await db.query(
      `UPDATE orders SET is_payment_confirmed = 1,is_prepared=1, total_amount=?
       WHERE id = ? AND chemist_id = ? LIMIT 1`,
      [payment[0].amount, order_id, chemist_id],
    );

    // =========================
    //  Update Medicines
    // =========================

    await db.query(
      `UPDATE order_medicines
       SET medicine_status = 'in_progress'
       WHERE order_id = ?
       AND availability = 'In Stock'
       AND medicine_status = 'pending'`,
      [order_id],
    );

    return res.json({
      status: true,
      message: "Payment verified",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

//============== Reject payment ==========

exports.rejectPayment = async (req, res) => {
  try {
    const order_id = Number(req.params.order_id);
    const { reason } = req.body;

    await db.query(
      `UPDATE order_payments SET
        payment_status = 'rejected',
        rejection_reason = ?
       WHERE order_id = ?`,
      [reason, order_id],
    );

    return res.json({
      status: true,
      message: "Payment rejected",
    });
  } catch (err) {
    return res.status(500).json({ status: false, message: err.message });
  }
};

//================== chemist order confirmation delivery only instore selected allowed ==========

exports.orderDeliveryConfirmationByChemist = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const order_id = Number(req.params.order_id);
    const { delivery_type } = req.body;

    // validation
    if (!chemist_id || !order_id || !delivery_type) {
      return res.status(400).json({
        status: false,
        message: "chemist_id, order_id and delivery_type required",
      });
    }

    //  chemist only store pickup confirm karega
    if (delivery_type !== "store_pickup") {
      return res.status(400).json({
        status: false,
        message: "Only store pickup can be confirmed by chemist",
      });
    }

    // validate ownership
    const [order] = await db.query(
      `SELECT id, is_delivered 
       FROM orders 
       WHERE id = ? AND chemist_id = ? LIMIT 1`,
      [order_id, chemist_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found or unauthorized",
      });
    }

    if (order[0].is_delivered === "delivered") {
      return res.status(400).json({
        status: false,
        message: "Order already delivered",
      });
    }

    //  update medicines
    await db.query(
      `UPDATE order_medicines
       SET 
         medicine_status = 'delivered',
         delivery_type = 'store_pickup',
         confirmed_by = 'chemist',
         delivered_at = NOW()
       WHERE order_id = ?
       AND medicine_status != 'cancelled'
       AND is_backorder = 0`,
      [order_id],
    );

    // update order
    await db.query(
      `UPDATE orders SET 
        is_delivered = 'delivered'
       WHERE id = ?`,
      [order_id],
    );

    return res.json({
      status: true,
      message: "Order collected by customer (verified by chemist)",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//===================== back order tracking by chemist ==============

exports.getBackorderMedicinesByChemist = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const order_id = Number(req.params.order_id);

    if (!chemist_id || !order_id) {
      return res.status(400).json({
        status: false,
        message: "chemist_id and order_id required",
      });
    }

    //  validate ownership
    const [order] = await db.query(
      `SELECT id, customer_id 
       FROM orders 
       WHERE id = ? AND chemist_id = ? LIMIT 1`,
      [order_id, chemist_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found or unauthorized",
      });
    }

    //  fetch backorder medicines with full tracking
    const [medicines] = await db.query(
      `SELECT 
        om.id,
        om.medicine_name,
        om.order_quantity,
        om.selling_price,
        om.medicine_status,
        om.delivery_type,
        om.confirmed_by,
        om.delivered_at,
        om.is_backorder
       FROM order_medicines om
       WHERE om.order_id = ?
       AND om.is_backorder = 1`,
      [order_id],
    );

    return res.json({
      status: true,
      data: {
        order_id,
        customer_id: order[0].customer_id,
        backorder_medicines: medicines,
      },
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//===================== back order status by chemist ==============

exports.updateBackorderMedicineStatusByChemist = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const medicine_id = Number(req.params.medicine_id);
    const { status, delivery_type } = req.body;

    console.log(req.body);
    const allowedStatus = [
      "in_progress",
      "out_for_delivery",
      "cancelled",
      "delivered",
    ];

    if (!chemist_id || !medicine_id || !status) {
      return res.status(400).json({
        status: false,
        message: "chemist_id, medicine_id and status required",
      });
    }

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        status: false,
        message: "Invalid status",
      });
    }

    //  validate
    const [rows] = await db.query(
      `SELECT om.id, om.medicine_status, om.is_backorder,
              o.chemist_id, o.is_delivered
       FROM order_medicines om
       JOIN orders o ON o.id = om.order_id
       WHERE om.id = ? LIMIT 1`,
      [medicine_id],
    );

    if (rows.length === 0 || rows[0].chemist_id !== chemist_id) {
      return res.status(404).json({
        status: false,
        message: "Medicine not found or unauthorized",
      });
    }

    const med = rows[0];

    if (med.medicine_status === "delivered") {
      return res.status(400).json({
        status: false,
        message: "Medicine already delivered",
      });
    }

    if (med.is_backorder !== 1) {
      return res.status(400).json({
        status: false,
        message: "Only backorder medicines allowed",
      });
    }

    //  already delivered skip
    // if (med.medicine_status === "delivered") {
    //   return res.status(400).json({
    //     status: false,
    //     message: "Already delivered",
    //   });
    // }

    if (med.medicine_status === "cancelled") {
      return res.status(400).json({
        status: false,
        message: "Already cancelled",
      });
    }

    console.log("delivery_type", delivery_type);

    //  HANDLE DELIVERED CASE
    if (status === "delivered") {
      if (!delivery_type) {
        return res.status(400).json({
          status: false,
          message: "delivery_type required for delivered",
        });
      }

      if (!["store_pickup", "home_delivery"].includes(delivery_type)) {
        return res.status(400).json({
          status: false,
          message: "delivery_type must be 'store_pickup' or 'home_delivery'",
        });
      }

      await db.query(
        `UPDATE order_medicines
         SET 
           medicine_status = 'delivered',
           delivery_type = ?,
           confirmed_by = 'chemist',
           delivered_at = NOW()
         WHERE id = ?`,
        [delivery_type, medicine_id],
      );

      return res.json({
        status: true,
        message: "Medicine marked as delivered",
      });
    }

    // normal update
    await db.query(
      `UPDATE order_medicines
       SET medicine_status = ?
       WHERE id = ?`,
      [status, medicine_id],
    );

    return res.json({
      status: true,
      message: `Updated to ${status}`,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================= bulk update status of backorder medicines by chemist ==========

exports.bulkUpdateBackorderStatusByChemist = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const { medicine_ids, status, delivery_type } = req.body;

    if (!chemist_id || !medicine_ids?.length || !status) {
      return res.status(400).json({
        status: false,
        message: "medicine_ids and status required",
      });
    }

    //  HANDLE BULK DELIVERED
    if (status === "delivered") {
      if (!delivery_type) {
        return res.status(400).json({
          status: false,
          message: "delivery_type required",
        });
      }

      const [result] = await db.query(
        `UPDATE order_medicines om
         JOIN orders o ON o.id = om.order_id
         SET 
           om.medicine_status = 'delivered',
           om.delivery_type = ?,
           om.confirmed_by = 'chemist',
           om.delivered_at = NOW()
         WHERE om.id IN (?)
         AND om.is_backorder = 1
         AND o.chemist_id = ?
         AND om.medicine_status NOT IN ('delivered','cancelled')`,
        [delivery_type, medicine_ids, chemist_id],
      );

      return res.json({
        status: true,
        message: `${result.affectedRows} medicines marked delivered`,
      });
    }

    // normal bulk update
    const [result] = await db.query(
      `UPDATE order_medicines om
       JOIN orders o ON o.id = om.order_id
       SET om.medicine_status = ?
       WHERE om.id IN (?)
       AND om.is_backorder = 1
       AND o.chemist_id = ?
       AND om.medicine_status NOT IN ('delivered','cancelled')`,
      [status, medicine_ids, chemist_id],
    );

    return res.json({
      status: true,
      message: `${result.affectedRows} medicines updated`,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//==================== out for delevery  =====================

exports.markBackorderOutForDelivery = async (req, res) => {
  try {
    const chemist_id = req.chemist?.id;
    const medicine_id = Number(req.params.medicine_id);

    const [rows] = await db.query(
      `SELECT om.id, om.medicine_status, o.chemist_id
       FROM order_medicines om
       JOIN orders o ON o.id = om.order_id
       WHERE om.id = ?`,
      [medicine_id],
    );

    if (rows.length === 0 || rows[0].chemist_id !== chemist_id) {
      return res.status(404).json({
        status: false,
        message: "Not found",
      });
    }

    if (rows[0].medicine_status !== "in_progress") {
      return res.status(400).json({
        status: false,
        message: "Must be in_progress first",
      });
    }

    await db.query(
      `UPDATE order_medicines
       SET medicine_status = 'out_for_delivery'
       WHERE id = ?`,
      [medicine_id],
    );

    return res.json({
      status: true,
      message: "Marked as out_for_delivery",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
