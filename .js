if (type === "customer") {

  // =========================
  // CHECK BY GOOGLE ID
  // =========================
  const [googleRows] = await db.query(
    `SELECT * FROM customers 
     WHERE google_id = ? 
     LIMIT 1`,
    [googleId]
  );

  if (googleRows.length > 0) {

    user = googleRows[0];

  } else {

    // =========================
    // CHECK BY EMAIL
    // =========================
    const [emailRows] = await db.query(
      `SELECT * FROM customers 
       WHERE LOWER(email) = ? 
       LIMIT 1`,
      [email]
    );

    if (emailRows.length > 0) {

      user = emailRows[0];

      // 🔥 LINK GOOGLE ACCOUNT
      await db.query(
        `UPDATE customers 
         SET 
           google_id = ?, 
           name = ?, 
           updated_at = NOW()
         WHERE id = ?`,
        [googleId, name, user.id]
      );

      user.google_id = googleId;
      user.name = name;

    } else {

      // =========================
      // CREATE NEW CUSTOMER
      // =========================
      const [result] = await db.query(
        `INSERT INTO customers 
        (
          email,
          google_id,
          name,
          role,
          is_mpin,
          created_at
        ) 
        VALUES (?, ?, ?, 'customer', 0, NOW())`,
        [email, googleId, name]
      );

      const [newUser] = await db.query(
        `SELECT * FROM customers WHERE id = ?`,
        [result.insertId]
      );

      user = newUser[0];
    }
  }

  // =========================
  // TOKEN
  // =========================
  const token = jwt.sign(
    {
      id: user.id,
      role: "customer",
      email: user.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "30d",
    }
  );

  // =========================
  // PROFILE CHECK
  // =========================
  const [rows] = await db.query(
    `SELECT is_profile_completed
     FROM customer_details
     WHERE LOWER(email) = ?
     LIMIT 1`,
    [email]
  );

  let is_profile_completed = 0;

  if (rows.length > 0) {
    is_profile_completed = rows[0].is_profile_completed || 0;
  }

  // =========================
  // RESPONSE
  // =========================
  return res.json({
    status: true,
    message: "Customer login successful",
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      google_id: user.google_id,
      role: user.role,
    },

    is_mpin: user.is_mpin === 1,
    is_profile_completed,
  });
}