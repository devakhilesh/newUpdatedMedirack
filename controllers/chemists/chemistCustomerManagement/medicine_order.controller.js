const db = require("../../../config/db");

// =================== add medincine details ========================

exports.medecineDetails = async (req, res) => {
  try {
    const order_id = Number(req.params.order_id);
    const medicines = req.body.medicines;

    if (!order_id || !Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({
        status: false,
        message: "order_id and medicines array required",
      });
    }

    //  Check order exists
    const [order] = await db.query(
      `SELECT id FROM orders WHERE id = ? LIMIT 1`,
      [order_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found",
      });
    }

    //  Get already added medicines
    const [existingMeds] = await db.query(
      `SELECT LOWER(medicine_name) AS name 
       FROM order_medicines 
       WHERE order_id = ?`,
      [order_id],
    );

    const existingNames = new Set(existingMeds.map((m) => m.name));

    const insertValues = [];
    const duplicateMeds = [];

    for (let med of medicines) {
      const {
        medicine_name,
        salt = null,
        dosage_form = "Tablet",
        mrp,
        selling_price,
        discounted_price = null,
        tablets_per_strip = null,
        strips_per_box = null,
        unit_of_measurement = "Tablet",
        packaging_type = "Strip",
        order_quantity,
        stock_quantity = 0,
        availability,
        drug_category = null,
        is_backorder = 0,
        backorder_date = null,
        next_refill_date = null,
        note = null,
      } = med;

      if (!medicine_name || !mrp || !selling_price || !order_quantity) {
        return res.status(400).json({
          status: false,
          message: `Missing required fields for medicine: ${medicine_name}`,
        });
      }

      //  Duplicate check
      if (existingNames.has(medicine_name.toLowerCase())) {
        duplicateMeds.push(medicine_name);
        continue;
      }

      //  Calculations
      const final_discounted_price = discounted_price ?? selling_price;
      const amount_saved = mrp - final_discounted_price;
      const discount_percent =
        mrp > 0 ? ((amount_saved / mrp) * 100).toFixed(2) : 0;

      // 🔄 Backorder
      const final_is_backorder = is_backorder ? 1 : 0;
      const final_availability =
        final_is_backorder === 1 ? "Out of Stock" : availability || "In Stock";

      if (final_is_backorder === 1 && !backorder_date) {
        return res.status(400).json({
          status: false,
          message: `Backorder date required for ${medicine_name}`,
        });
      }

      insertValues.push([
        order_id,
        medicine_name,
        salt,
        dosage_form,
        mrp,
        selling_price,
        final_discounted_price,
        discount_percent,
        amount_saved,
        tablets_per_strip,
        strips_per_box,
        unit_of_measurement,
        packaging_type,
        order_quantity,
        stock_quantity,
        final_availability,
        drug_category,
        final_is_backorder,
        backorder_date,
        next_refill_date,
        note,
      ]);
    }

    //  If all are duplicates
    if (insertValues.length === 0) {
      return res.status(400).json({
        status: false,
        message: "All medicines already added",
        duplicates: duplicateMeds,
      });
    }

    //  Insert only new medicines
    await db.query(
      `INSERT INTO order_medicines (
        order_id,
        medicine_name,
        salt,
        dosage_form,
        mrp,
        selling_price,
        discounted_price,
        discount_percent,
        amount_saved,
        tablets_per_strip,
        strips_per_box,
        unit_of_measurement,
        packaging_type,
        order_quantity,
        stock_quantity,
        availability,
        drug_category,
        is_backorder,
        backorder_date,
        next_refill_date,
        note
      ) VALUES ?`,
      [insertValues],
    );

    //  Update total
    // await db.query(
    //   `UPDATE orders 
    //    SET total_amount = (
    //      SELECT SUM(discounted_price * order_quantity)
    //      FROM order_medicines
    //      WHERE order_id = ?
    //    )
    //    WHERE id = ?`,
    //   [order_id, order_id],
    // );

    await db.query(`UPDATE orders SET is_medicines_added = 1 WHERE id = ?`, [
      order_id,
    ]);

    return res.status(200).json({
      status: true,
      message:
        duplicateMeds.length > 0
          ? "Some medicines were skipped (already added)"
          : "Medicines added successfully",
      duplicates: duplicateMeds,
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================ get normal details of mediciness ===================

exports.getOrderMedicinesNorm = async (req, res) => {
  try {
    const order_id = Number(req.params.order_id);

    if (!order_id) {
      return res.status(400).json({
        status: false,
        message: "order_id required",
      });
    }

    //  Fetch medicines
    const [rows] = await db.query(
      `SELECT 
        id AS medicine_id,
        medicine_name,
        salt,
        dosage_form,
        order_quantity,
        discounted_price,
        (discounted_price * order_quantity) AS total_price,
        availability,
        is_backorder,
        backorder_date
       FROM order_medicines
       WHERE order_id = ?
       ORDER BY id DESC`,
      [order_id],
    );

    //  Separate lists
    const available_items = [];
    const backorder_items = [];

    rows.forEach((item) => {
      if (item.is_backorder === 1) {
        backorder_items.push({
          ...item,
          status: "Out of Stock",
          message: item.backorder_date
            ? `Available on ${item.backorder_date}`
            : "Backorder",
        });
      } else {
        available_items.push({
          ...item,
          status: "In Stock",
          message: `Ready · Qty: ${item.order_quantity}`,
        });
      }
    });

    return res.status(200).json({
      status: true,

      items_available: {
        count: available_items.length,
        items: available_items,
      },

      backordered_items: {
        count: backorder_items.length,
        items: backorder_items,
      },
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================= get Medicine Bill Summary Full details ============

exports.getFullOrderDetailsBill = async (req, res) => {
  try {
    const order_id = Number(req.params.order_id);

    if (!order_id) {
      return res.status(400).json({
        status: false,
        message: "order_id required",
      });
    }

    // 🔹 Order + Address
    const [order] = await db.query(
      `SELECT 
        o.id AS order_id,
        o.total_amount,
        o.is_payment_confirmed,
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
       LEFT JOIN customer_addresses a ON o.address_id = a.id
       WHERE o.id = ? LIMIT 1`,
      [order_id],
    );

    if (order.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Order not found",
      });
    }

    // 🔹 Medicines (with proper IDs)
    const [medicines] = await db.query(
      `SELECT 
        id AS medicine_id,
        order_id,
        medicine_name,
        salt,
        dosage_form,
        order_quantity,
        mrp,
        selling_price,
        discounted_price,
        discount_percent,
        amount_saved,
        (discounted_price * order_quantity) AS total_price,
        availability,
        medicine_status,
        is_backorder,
        backorder_date,
        note,
        created_at
       FROM order_medicines
       WHERE order_id = ?
       ORDER BY id DESC`,
      [order_id],
    );

    //  Split
    const available_items = medicines.filter((m) => m.is_backorder === 0);
    const backorder_items = medicines.filter((m) => m.is_backorder === 1);

    //  Billing
    const [billing] = await db.query(
      `SELECT 
        IFNULL(SUM(mrp * order_quantity),0) AS total_mrp,
        IFNULL(SUM(discounted_price * order_quantity),0) AS subtotal,
        IFNULL(SUM((mrp - discounted_price) * order_quantity),0) AS total_savings
       FROM order_medicines
       WHERE order_id = ?`,
      [order_id],
    );

    // const subtotal = billing[0].subtotal;
    // const tax = +(subtotal * 0.12).toFixed(2);
    // const shipping = subtotal > 500 ? 0 : 40;
    // const total_payable = +(subtotal + tax + shipping).toFixed(2);

    const subtotal = Number(billing[0].subtotal || 0);

    const tax = Number((subtotal * 0.12).toFixed(2));

    const shipping = subtotal > 500 ? 0 : 40;

    const total_payable = Number((subtotal + tax + shipping).toFixed(2));

    return res.status(200).json({
      status: true,

      order: order[0],

      items: {
        total_items: medicines.length,

        available_count: available_items.length,
        backorder_count: backorder_items.length,

        available_items,
        backorder_items,

        //  flat list also (useful for edit/delete)
        // all_items: medicines,
      },

      billing: {
        total_mrp: billing[0].total_mrp,
        subtotal,
        tax,
        shipping,
        total_payable,
        total_savings: billing[0].total_savings,
      },
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================== Medicine Particular Update ========================

exports.updateOrderMedicine = async (req, res) => {
  try {
    const medicine_id = Number(req.params.medicine_id);
    const chemist_id = req.chemist?.id;
    const updates = req.body;

    if (!medicine_id || !chemist_id) {
      return res.status(400).json({
        status: false,
        message: "medicine_id and chemist auth required",
      });
    }

    // Get medicine with order relation
    const [rows] = await db.query(
      `SELECT om.*, o.chemist_id 
       FROM order_medicines om
       JOIN orders o ON om.order_id = o.id
       WHERE om.id = ? LIMIT 1`,
      [medicine_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Medicine not found",
      });
    }

    const existing = rows[0];

    // Authorization check
    if (existing.chemist_id !== chemist_id) {
      return res.status(403).json({
        status: false,
        message: "Unauthorized: You cannot update this medicine",
      });
    }

    // Final medicine name after update
    const final_name = (
      updates.medicine_name || existing.medicine_name
    ).toLowerCase();

    // Duplicate check (same order, different record)
    const [dup] = await db.query(
      `SELECT id FROM order_medicines 
       WHERE order_id = ? 
       AND LOWER(medicine_name) = ? 
       AND id != ? 
       LIMIT 1`,
      [existing.order_id, final_name, medicine_id],
    );

    if (dup.length > 0) {
      return res.status(400).json({
        status: false,
        message: "Medicine already added in this order",
      });
    }

    // Price calculations
    const mrp = updates.mrp ?? existing.mrp;
    const discounted_price =
      updates.discounted_price ?? existing.discounted_price;

    const amount_saved = mrp - discounted_price;
    const discount_percent =
      mrp > 0 ? ((amount_saved / mrp) * 100).toFixed(2) : 0;

    // Update query
    await db.query(
      `UPDATE order_medicines SET
        medicine_name = COALESCE(?, medicine_name),
        salt = COALESCE(?, salt),
        dosage_form = COALESCE(?, dosage_form),
        mrp = COALESCE(?, mrp),
        selling_price = COALESCE(?, selling_price),
        discounted_price = COALESCE(?, discounted_price),
        discount_percent = ?,
        amount_saved = ?,
        order_quantity = COALESCE(?, order_quantity),
        availability = COALESCE(?, availability),
        is_backorder = COALESCE(?, is_backorder),
        backorder_date = COALESCE(?, backorder_date),
        note = COALESCE(?, note)
       WHERE id = ?`,
      [
        updates.medicine_name,
        updates.salt,
        updates.dosage_form,
        updates.mrp,
        updates.selling_price,
        updates.discounted_price,
        discount_percent,
        amount_saved,
        updates.order_quantity,
        updates.availability,
        updates.is_backorder,
        updates.backorder_date,
        updates.note,
        medicine_id,
      ],
    );

    // Update order total after modification
    // await db.query(
    //   `UPDATE orders 
    //    SET total_amount = (
    //      SELECT IFNULL(SUM(discounted_price * order_quantity), 0)
    //      FROM order_medicines
    //      WHERE order_id = ?
    //    )
    //    WHERE id = ?`,
    //   [existing.order_id, existing.order_id],
    // );

    return res.status(200).json({
      status: true,
      message: "Medicine updated successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================== Delete Particular Medicine ========================

exports.deleteOrderMedicine = async (req, res) => {
  try {
    const medicine_id = Number(req.params.medicine_id);
    const chemist_id = req.chemist?.id;

    if (!medicine_id || !chemist_id) {
      return res.status(400).json({
        status: false,
        message: "medicine_id and chemist auth required",
      });
    }

    // Get medicine + order details
    const [rows] = await db.query(
      `SELECT om.id, om.order_id, o.chemist_id, o.is_delivered
       FROM order_medicines om
       JOIN orders o ON om.order_id = o.id
       WHERE om.id = ? LIMIT 1`,
      [medicine_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "Medicine not found",
      });
    }

    const data = rows[0];

    // Authorization check
    if (data.chemist_id !== chemist_id) {
      return res.status(403).json({
        status: false,
        message: "Unauthorized: You cannot delete this medicine",
      });
    }

    // Prevent delete after delivery
    if (data.is_delivered === "delivered") {
      return res.status(400).json({
        status: false,
        message: "Cannot delete medicine from delivered order",
      });
    }

    // Delete medicine
    await db.query(`DELETE FROM order_medicines WHERE id = ?`, [medicine_id]);

    // Update order total
    // await db.query(
    //   `UPDATE orders 
    //    SET total_amount = (
    //      SELECT IFNULL(SUM(discounted_price * order_quantity), 0)
    //      FROM order_medicines
    //      WHERE order_id = ?
    //    )
    //    WHERE id = ?`,
    //   [data.order_id, data.order_id],
    // );

    // Optional: if no medicines left
    await db.query(
      `UPDATE orders 
       SET is_medicines_added = 
         (SELECT CASE WHEN COUNT(*) > 0 THEN 1 ELSE 0 END 
          FROM order_medicines WHERE order_id = ?)
       WHERE id = ?`,
      [data.order_id, data.order_id],
    );

    return res.status(200).json({
      status: true,
      message: "Medicine deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

