const jwt = require("jsonwebtoken");
const db = require("../config/db");
const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";

//======================== Customer  Authentication =========================

exports.authMiddlewareCustomer = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "Authorization token required",
      });
    }

    const token = authHeader.substring(7);

    //  sync verify
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    //  blacklist check also check for role
    const [blacklistRows] = await db.query(
      `SELECT id FROM blacklist_tokens
       WHERE token = ? AND role = ? AND expires_at > NOW()
       LIMIT 1`,
      [token, decoded.role],
    );

    // console.log("Blacklist check for token:", token, "Role:", decoded.role, "Blacklist rows found:", blacklistRows.length);

    if (blacklistRows.length > 0) {
      return res.status(401).json({
        success: false,
        error: "Token has been logged out",
      });
    }

    //  user fetch
    const [customerRows] = await db.query(
      "SELECT * FROM customers WHERE id = ?",
      [decoded.id],
    );

    const customer = customerRows[0];

    if (!customer) {
      return res.status(404).json({
        success: false,
        error: "customer not found",
      });
    }

    if (customer.role !== "customer") {
      return res.status(403).json({
        status: false,
        message: "Access denied",
      });
    }

  // if (!customer.m_pin) {
  //     return res.status(403).json({
  //       status: false,
  //       message: "Access denied due to m_pin",
  //     });
  //   }

    req.customer = customer;

    req.token = token; // for logout use

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: "Invalid or expired token",
    });
  }
};
