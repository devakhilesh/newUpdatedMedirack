// const jwt = require("jsonwebtoken");
// const db = require("../config/db");
 
// const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";
 
// exports.authMiddlewareChemist = async (req, res, next) => {
//   try {
//     const authHeader = req.headers["authorization"];

//     if (!authHeader || !authHeader.startsWith("Bearer ")) {
//       return res.status(401).json({
//         success: false,
//         error: "Authorization token required",
//       });
//     }

//     const token = authHeader.substring(7);

//     //  sync verify
//     let decoded;
//     try {
//       decoded = jwt.verify(token, JWT_SECRET);
//     } catch (err) {
//       return res.status(401).json({
//         success: false,
//         error: "Invalid or expired token",
//       });
//     }

//     //  blacklist check also check for role
//     const [blacklistRows] = await db.query(
//       `SELECT id FROM blacklist_tokens
//        WHERE token = ? AND role = ? AND expires_at > NOW()
//        LIMIT 1`,
//       [token, decoded.role],
//     );

//     if (blacklistRows.length > 0) {
//       return res.status(401).json({
//         success: false,
//         error: "Token has been logged out",
//       });
//     }
 
//     //  user fetch
//     const [chemistRows] = await db.query(
//       "SELECT * FROM chemist_shop_details WHERE id = ?",
//       [decoded.id],
//     );
  
//     const chemist = chemistRows[0];

//     if (!chemist) {
//       return res.status(404).json({
//         success: false,
//         error: "chemist not found",
//       });
//     }

//     req.chemist = chemist;

//     req.token = token; // for logout use

//     next();
//   } catch (error) {
//     return res.status(401).json({
//       success: false,
//       error: err.message,
//     });
//   }
// };



const jwt = require("jsonwebtoken");
const db = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";

exports.authMiddlewareChemist = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "Authorization token required",
      });
    }

    const token = authHeader.substring(7);

    // =========================
    // VERIFY TOKEN
    // =========================
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: "Invalid or expired token",
      });
    }

    // =========================
    // ROLE CHECK (IMPORTANT)
    // =========================
    if (decoded.role !== "chemist") {
      return res.status(403).json({
        success: false,
        error: "Access denied",
      });
    }

    // =========================
    // BLACKLIST CHECK
    // =========================
    const [blacklistRows] = await db.query(
      `SELECT id FROM blacklist_tokens
       WHERE token = ? AND role = ? AND expires_at > NOW()
       LIMIT 1`,
      [token, decoded.role]
    );

    if (blacklistRows.length > 0) {
      return res.status(401).json({
        success: false,
        error: "Token has been logged out",
      });
    }

    // =========================
    // FETCH CHEMIST
    // =========================
    const [chemistRows] = await db.query(
      `SELECT * 
       FROM chemist_shop_details 
       WHERE id = ? LIMIT 1`,
      [decoded.id]
    );

    if (chemistRows.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Chemist not found",
      });
    }

    const chemist = chemistRows[0];

    // =========================
    // ACTIVE CHECK
    // =========================
    if (chemist.is_active === 0) {
      return res.status(403).json({
        success: false,
        error: "Account is inactive",
      });
    }

    // =========================
    // ATTACH DATA
    // =========================
    req.chemist = chemist;
    req.token = token;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      error: error.message, // ✅ fixed
    });
  }
};