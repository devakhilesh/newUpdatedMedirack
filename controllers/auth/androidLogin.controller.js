const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");
const db = require("../../config/db");

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ================= ANDROID GOOGLE LOGIN =================

exports.googleAndroidLogin = async (req, res) => {
  try {
    const { idToken, type } = req.body; // will add fcm token in future

    if (!idToken || !type) {
      return res.status(400).json({
        status: false,
        message: "idToken and type required",
      });
    }
    // // console.log("tokenid", idToken);

    // ================= VERIFY TOKEN =================

    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    // console.log("ticket", ticket);

    const payload = ticket.getPayload();

    // console.log("payload", payload);

    if (!payload.email) {
      return res.status(400).json({
        status: false,
        message: "No email found",
      });
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const name = payload.name;
    const profilePic = payload.picture;

    let user;

    // =====================================================
    // ===================== CHEMIST ========================
    // =====================================================
    if (type === "chemist") {
      //  Check by google_id
      const [googleRows] = await db.query(
        "SELECT * FROM chemist_shop_details WHERE google_id = ? LIMIT 1",
        [googleId],
      );

      if (googleRows.length > 0) {
        user = googleRows[0];
      } else {
        //  Check by email
        const [emailRows] = await db.query(
          "SELECT * FROM chemist_shop_details WHERE email = ? LIMIT 1",
          [email],
        );

        if (emailRows.length > 0) {
          user = emailRows[0];

          //  Link google
          await db.query(
            `UPDATE chemist_shop_details 
             SET google_id = ?, owner_name = ?, updated_at = NOW()
             WHERE id = ?`,
            [googleId, name, user.id],
          );

          user.google_id = googleId;
        } else {
          //  Create new
          const [result] = await db.query(
            `INSERT INTO chemist_shop_details 
            (email, google_id, owner_name, role, status, is_profile_completed, created_at) 
            VALUES (?, ?, ?, 'chemist', 'pending', 0, NOW())`,
            [email, googleId, name],
          );

          const [newUser] = await db.query(
            "SELECT * FROM chemist_shop_details WHERE id = ?",
            [result.insertId],
          );

          user = newUser[0];
        }
      }

      //  store_id logic SAME
      if (!user.store_id) {
        const randomStr = Math.random()
          .toString(36)
          .substring(2, 4)
          .toUpperCase();

        const store_id = `RX${randomStr}${user.id}`;

        await db.query(
          `UPDATE chemist_shop_details SET store_id = ? WHERE id = ?`,
          [store_id, user.id],
        );

        user.store_id = store_id;
      }

      //  TOKEN
      const token = jwt.sign(
        {
          id: user.id,
          role: "chemist",
          email: user.email,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
      );

      // ================= ALL APPROVED CHECK =================

      const [[shop], [kyc], [license], [pharma], [bank]] = await Promise.all([
        db.query(`SELECT status FROM chemist_shop_details WHERE id = ?`, [
          user.id,
        ]),
        db.query(`SELECT status FROM chemist_kyc WHERE chemist_id = ?`, [
          user.id,
        ]),
        db.query(`SELECT status FROM drug_licenses WHERE chemist_id = ?`, [
          user.id,
        ]),
        db.query(`SELECT status FROM pharmacists WHERE chemist_id = ?`, [
          user.id,
        ]),
        db.query(
          `SELECT status FROM chemist_bank_gst_statements WHERE chemist_id = ?`,
          [user.id],
        ),
      ]);

      const allApproved =
        shop.length > 0 &&
        shop[0].status === "approved" &&
        kyc.length > 0 &&
        license.length > 0 &&
        pharma.length > 0 &&
        bank.length > 0 &&
        kyc.every((x) => x.status === "approved") &&
        license.every((x) => x.status === "approved") &&
        pharma.every((x) => x.status === "approved") &&
        bank.every((x) => x.status === "approved");

      // ================= FINAL RESPONSE =================

      return res.json({
        status: true,
        message: "Login successful",
        token,
        chemist: user,
        all_approved: allApproved ? 1 : 0,
      });
    }

    // =====================================================
    // ===================== CUSTOMER =======================
    // =====================================================
    if (type === "customer") {
      //  Check by google_id
      const [googleRows] = await db.query(
        "SELECT * FROM customers WHERE google_id = ? LIMIT 1",
        [googleId],
      );

      if (googleRows.length > 0) {
        user = googleRows[0];
      } else {
        //  Check by email
        const [emailRows] = await db.query(
          "SELECT * FROM customers WHERE email = ? LIMIT 1",
          [email],
        );

        if (emailRows.length > 0) {
          user = emailRows[0];

          await db.query(
            `UPDATE customers 
             SET google_id = ?, name = ?, updated_at = NOW()
             WHERE id = ?`,
            [googleId, name, user.id],
          );

          user.google_id = googleId;
        } else {
          //  Create new
          const [result] = await db.query(
            `INSERT INTO customers 
            (email, google_id, name, is_mpin, created_at) 
            VALUES (?, ?, ?, 0, NOW())`,
            [email, googleId, name],
          );

          const [newUser] = await db.query(
            "SELECT * FROM customers WHERE id = ?",
            [result.insertId],
          );

          user = newUser[0];
        }
      }

      //  customer_unique_id SAME
      let customer_unique_id = user.customer_unique_id;

      if (!customer_unique_id) {
        const randomStr = Math.random()
          .toString(36)
          .substring(2, 4)
          .toUpperCase();

        customer_unique_id = `RX${randomStr}${user.id}`;

        await db.query(
          `UPDATE customers SET customer_unique_id = ? WHERE id = ?`,
          [customer_unique_id, user.id],
        );

        user.customer_unique_id = customer_unique_id;
      }

      //  chemist_customers sync SAME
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
        [user.id, customer_unique_id, email, user.id, customer_unique_id],
      );

      //  customer_details sync SAME
      await db.query(
        `INSERT INTO customer_details (email, customer_id, customer_name)
   VALUES (?, ?, ?)
   ON DUPLICATE KEY UPDATE
     customer_id = IF(
       customer_id IS NULL OR customer_id <> VALUES(customer_id),
       VALUES(customer_id),
       customer_id
     ),
     customer_name = IF(
       customer_name IS NULL OR customer_name = '',
       VALUES(customer_name),
       customer_name
     )`,
        [email, user.id, name],
      );

      //  TOKEN
      const token = jwt.sign(
        {
          id: user.id,
          role: "customer",
          email: email,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
      );

      const [rows] = await db.query(
        `SELECT 
        is_profile_completed
       FROM customer_details
       WHERE LOWER(email) = ?`,
        [email],
      );

      let is_profile_completed;
      if (rows[0].length === 0) {
        is_profile_completed = 0;
      } else {
        is_profile_completed = rows[0].is_profile_completed;
      }

      return res.json({
        status: true,
        message: "Customer login successful",
        token,
        user,
        is_mpin: user.is_mpin === 1,
        is_profile_completed: is_profile_completed,
      });
    }

    return res.status(400).json({
      status: false,
      message: "Invalid type",
    });
  } catch (err) {
    console.error("Android Google Login Error:", err);

    return res.status(500).json({
      status: false,
      message: "Google login failed",
    });
  }
};
