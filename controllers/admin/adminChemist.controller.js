const db = require("../../config/db");

exports.renderChemistsPage = (req, res) => {
  if (!req.session.admin) {
    return res.redirect("/admin/login");
  }
  res.render("admin/chemist/chemists", {
    pageTitle: "All Chemists",
    activePage: "chemists",
    admin: req.session.admin,
  }); 
};
//================ get All chemist ========

exports.getAllChemists = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    // Filter parameters
    const { status, is_active, search } = req.query;

    let baseQuery = `
      SELECT
        id,
        owner_name,
        email,
        mobile,
        store_name,
        shop_type,
        store_id,
        address_1,
        address_2,
        city,
        country,
        pincode,
        status,
        is_active,
        is_profile_completed,
        created_at,
        updated_at
      FROM chemist_shop_details
      WHERE 1=1
    `;

    const queryParams = [];
    let whereClauses = [];

    // Apply filters
    if (status) {
      whereClauses.push(`status = ?`);
      queryParams.push(status);
    }

    if (is_active !== undefined) {
      whereClauses.push(`is_active = ?`);
      queryParams.push(is_active === "true" || is_active === "1" ? 1 : 0);
    }

    if (search) {
      whereClauses.push(`
        (store_name LIKE ? OR owner_name LIKE ? OR email LIKE ? OR mobile LIKE ? OR store_id LIKE ?)
      `);
      const likePattern = `%${search}%`;
      queryParams.push(
        likePattern,
        likePattern,
        likePattern,
        likePattern,
        likePattern,
      );
    }

    if (whereClauses.length) {
      baseQuery += ` AND ${whereClauses.join(" AND ")}`;
    }

    // Count total records for pagination metadata
    const countQuery = baseQuery.replace(
      /SELECT[\s\S]*?FROM/,
      "SELECT COUNT(*) as total FROM",
    );
    const [countRows] = await db.query(countQuery, queryParams);
    const totalRecords = countRows[0]?.total || 0;

    // Add ORDER BY and pagination
    baseQuery += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    queryParams.push(limit, offset);

    // Execute main query
    const [rows] = await db.query(baseQuery, queryParams);

    const chemists = rows.map((chemist) => {
      if (chemist.status !== "rejected" && chemist.rejection_reason) {
        delete chemist.rejection_reason;
      }
      return chemist;
    });

    // Prepare pagination metadata

    const totalPages = Math.ceil(totalRecords / limit);

    return res.status(200).json({
      status: true,
      message: "Chemists fetched successfully",
      data: {
        chemists,
        pagination: {
          current_page: page,
          per_page: limit,
          total_records: totalRecords,
          total_pages: totalPages,
        },
      },
    });
  } catch (err) {
    console.error("getAllChemists Error:", err);
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get Single chemist details =====================

exports.getSingleChemist = async (req, res) => {
  try {
    const chemistId = req.params.id;

    if (!chemistId) {
      return res.status(400).json({
        status: false,
        message: "Chemist ID is required",
      });
    }

    // 🔹 Parallel queries (fast performance)
    const [[basic], [kyc], [licenses], [pharmacists], [bank], [images]] =
      await Promise.all([
        db.query(`SELECT * FROM chemist_shop_details WHERE id = ? LIMIT 1`, [
          chemistId,
        ]),

        db.query(
          `SELECT full_name, aadhaar_number, pan_number,
                aadhaar_front, aadhaar_back, pan_file,status
         FROM chemist_kyc WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),

        db.query(
          `SELECT license_number, expiry_date, license_file,status
         FROM drug_licenses WHERE chemist_id = ?`,
          [chemistId],
        ),

        db.query(
          `SELECT name, registration_number, certificate_file,status
         FROM pharmacists WHERE chemist_id = ?`,
          [chemistId],
        ),

        db.query(
          `SELECT account_name, bank_name, account_number, ifsc_code,
                cancelled_cheque, gst_number, gst_certificate,status
         FROM chemist_bank_gst_statements WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),

        db.query(
          `SELECT image_inside, image_outside
         FROM chemist_shop_images WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),
      ]);
 
    //  Structure response section-wise
    const response = {
      basic_details: basic[0] || null,

      kyc_details: kyc[0] || null,

      drug_licenses: licenses || [],

      pharmacists: pharmacists || [],

      bank_gst_details: bank[0] || null,

      shop_images: images[0] || null,
    };

    // 🔥 Optional: hide rejection reason if not rejected
    if (
      response.basic_details &&
      response.basic_details.status !== "rejected"
    ) {
      delete response.basic_details.rejection_reason;
    }

    return res.status(200).json({
      status: true,
      message: "Detailed profile fetched successfully",
      data: response,
    });
  } catch (err) {
    console.error("getDetaildProfile Error:", err);
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//========================== update status (approve/reject) =========================


exports.updateChemistStatus = async (req, res) => {
  try {
    const chemistId = req.params.id;
    const { section, status, rejection_reason } = req.body;

    if (!chemistId || !section || !status) {
      return res.status(400).json({
        status: false,
        message: "chemistId, section and status required",
      });
    }

    const validStatus = ["pending", "under_review", "approved", "rejected"];
    if (!validStatus.includes(status)) {
      return res.status(400).json({
        status: false,
        message: "Invalid status",
      });
    }

    if (status === "rejected" && !rejection_reason) {
      return res.status(400).json({
        status: false,
        message: "Rejection reason required",
      });
    }

    let query = "";
    let values = [];

    switch (section) {
      case "shop":
        query = `UPDATE chemist_shop_details 
                 SET status = ?, rejection_reason = ? 
                 WHERE id = ?`;
        values = [status, rejection_reason || null, chemistId];
        break;

      case "kyc":
        query = `UPDATE chemist_kyc 
                 SET status = ? 
                 WHERE chemist_id = ?`;
        values = [status, chemistId];
        break;

      case "license":
        query = `UPDATE drug_licenses 
                 SET status = ? 
                 WHERE chemist_id = ?`;
        values = [status, chemistId];
        break;

      case "pharmacist":
        query = `UPDATE pharmacists 
                 SET status = ? 
                 WHERE chemist_id = ?`;
        values = [status, chemistId];
        break;

      case "bank":
        query = `UPDATE chemist_bank_gst_statements 
                 SET status = ? 
                 WHERE chemist_id = ?`;
        values = [status, chemistId];
        break;

      default:
        return res.status(400).json({
          status: false,
          message: "Invalid section",
        });
    }

    await db.query(query, values);

    return res.json({
      status: true,
      message: `${section} status updated successfully`,
    });

  } catch (err) {
    console.error("verifyChemistSection Error:", err);
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

// exports.updateChemistStatus = async (req, res) => {
//   try {
//     const chemistId = req.params.id;
//     const { status, rejection_reason } = req.body;

//     if (!chemistId) {
//       return res.status(400).json({
//         status: false,
//         message: "Chemist ID is required",
//       });
//     }

//     if (status === "rejected" && !rejection_reason) {
//       return res.status(400).json({
//         status: false,
//         message: "Rejection reason is required when rejecting a chemist",
//       });
//     }
//     await db.query(
//       `UPDATE chemist_shop_details SET status = ?, rejection_reason = ? WHERE id = ?`,
//       [status, status === "rejected" ? rejection_reason : null, chemistId],
//     );
//     return res.status(200).json({
//       status: true,
//       message: "Chemist status updated successfully",
//     });
//   } catch (err) {
//     console.error("updateStatus Error:", err);
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };


