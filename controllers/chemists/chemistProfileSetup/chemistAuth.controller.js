const jwt = require("jsonwebtoken");
const db = require("../../../config/db");
const {
  normalize,
  isNonEmptyString,
  isValidLongitude,
  isValidLatitude,
  isValidPincode,
  isValidMobile,
  isValidTime,
  isValidBoolLike,
} = require("../../../validations/validation");

const JWT_SECRET = process.env.JWT_SECRET || "my-shared-secret-key";

//====================== login with google  after ===============

exports.googleCallback = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(400).json({
        status: false,
        message: "User not found",
      });
    }

    // Get full chemist
    const [rows] = await db.query(
      `SELECT * FROM chemist_shop_details WHERE id = ?`,
      [user.id],
    );

    if (rows.length === 0) {
      return res.status(400).json({
        status: false,
        message: "Chemist not found",
      });
    }

    let chemist = rows[0];

    // Generate store_id if missing
    if (!chemist.store_id) {
      const randomStr = Date.now().toString(36).toUpperCase();
      const newStoreId = `RX${randomStr}${chemist.id}`;

      await db.query(
        `UPDATE chemist_shop_details SET store_id = ? WHERE id = ?`,
        [newStoreId, chemist.id],
      );

      // update locally (no extra DB hit)
      chemist.store_id = newStoreId;
    }

    const token = jwt.sign(
      {
        id: chemist.id,
        role: chemist.role || "chemist",
        email: chemist.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "30d" },
    );

    return res.json({
      status: true,
      message: "Login successful",
      token,
      chemist,
    });
  } catch (err) {
    console.error("Google Login Error:", err);

    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
//================== complete chemist profile details =========

exports.completeChemistBasicDetails = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;
    let store_id = req?.chemist?.store_id;

    if (!chemistId) {
      return res.status(401).json({
        status: false,
        message: "Try to re-login",
      });
    }

    let {
      // owner_name,
      mobile,
      store_name,
      shop_type,
      // store_id,
      address_1,
      address_2,
      city,
      country,
      pincode,
      latitude,
      longitude,
      opening_time,
      closing_time,
      home_delivery,
      delivery_radius,
      terms_accepted,
    } = req.body;

    // owner_name = normalize(owner_name);
    mobile = normalize(mobile);
    store_name = normalize(store_name);
    shop_type = normalize(shop_type);
    store_id = normalize(store_id);
    address_1 = normalize(address_1);
    address_2 = normalize(address_2);
    city = normalize(city);
    country = normalize(country);
    pincode = normalize(pincode);
    latitude = normalize(latitude);
    longitude = normalize(longitude);
    opening_time = normalize(opening_time);
    closing_time = normalize(closing_time);
    delivery_radius = normalize(delivery_radius);

    const errors = {};

    // if (!isNonEmptyString(owner_name))
    //   errors.owner_name = "owner_name is required";
    if (!isNonEmptyString(mobile)) errors.mobile = "mobile is required";
    if (!isNonEmptyString(store_name))
      errors.store_name = "store_name is required";
    if (!isNonEmptyString(shop_type))
      errors.shop_type = "shop_type is required";
    if (!isNonEmptyString(store_id)) errors.store_id = "store_id is required";
    if (!isNonEmptyString(address_1))
      errors.address_1 = "address_1 is required";
    if (!isNonEmptyString(city)) errors.city = "city is required";
    if (!isNonEmptyString(country)) errors.country = "country is required";
    if (!isNonEmptyString(pincode)) errors.pincode = "pincode is required";

    const allowedShopTypes = ["retail", "wholesale", "both"];
    if (
      isNonEmptyString(shop_type) &&
      !allowedShopTypes.includes(shop_type.trim().toLowerCase())
    ) {
      errors.shop_type = `shop_type must be one of: ${allowedShopTypes.join(", ")}`;
    }

    if (isNonEmptyString(mobile) && !isValidMobile(mobile)) {
      errors.mobile = "Enter a valid 10-digit mobile number";
    }

    if (isNonEmptyString(pincode) && !isValidPincode(pincode)) {
      errors.pincode = "Enter a valid pincode";
    }

    if (isNonEmptyString(latitude) && !isValidLatitude(latitude)) {
      errors.latitude = "Enter a valid latitude";
    }

    if (isNonEmptyString(longitude) && !isValidLongitude(longitude)) {
      errors.longitude = "Enter a valid longitude";
    }

    if (isNonEmptyString(opening_time) && !isValidTime(opening_time)) {
      errors.opening_time = "opening_time must be in HH:mm format";
    }

    if (isNonEmptyString(closing_time) && !isValidTime(closing_time)) {
      errors.closing_time = "closing_time must be in HH:mm format";
    }

    if (
      home_delivery !== undefined &&
      home_delivery !== null &&
      !isValidBoolLike(home_delivery)
    ) {
      errors.home_delivery = "home_delivery must be boolean-like";
    }

    if (
      terms_accepted !== undefined &&
      terms_accepted !== null &&
      !isValidBoolLike(terms_accepted)
    ) {
      errors.terms_accepted = "terms_accepted must be boolean-like";
    }

    if (
      delivery_radius !== undefined &&
      delivery_radius !== null &&
      String(delivery_radius).trim() !== ""
    ) {
      const radiusNum = Number(delivery_radius);
      if (!Number.isFinite(radiusNum) || radiusNum < 0) {
        errors.delivery_radius = "delivery_radius must be a positive number";
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        status: false,
        message: "Validation failed",
        errors,
      });
    }

    const [mobileExists] = await db.query(
      "SELECT id FROM chemist_shop_details WHERE mobile = ? AND id != ? LIMIT 1",
      [mobile.trim(), chemistId],
    );

    if (mobileExists.length > 0) {
      return res.status(409).json({
        status: false,
        message: "Mobile number already exists",
      });
    }

    const [storeIdExists] = await db.query(
      "SELECT id FROM chemist_shop_details WHERE store_id = ? AND id != ? LIMIT 1",
      [store_id.trim(), chemistId],
    );

    if (storeIdExists.length > 0) {
      return res.status(409).json({
        status: false,
        message: "Store ID already exists",
      });
    }
    // owner_name is optional abhi to but agr future me jarurt pdti hai to ye check kr dena

    const updateQuery = `
      UPDATE chemist_shop_details
      SET
        mobile = ?,
        store_name = ?,
        shop_type = ?,
        store_id = ?,
        address_1 = ?,
        address_2 = ?,
        city = ?,
        country = ?,
        pincode = ?,
        latitude = ?,
        longitude = ?,
        opening_time = ?,
        closing_time = ?,
        home_delivery = ?,
        delivery_radius = ?,
        terms_accepted = ?,
        is_profile_completed = 1,
        updated_at = NOW()
      WHERE id = ?
      LIMIT 1
    `;

    const updateParams = [
      mobile.trim(),
      store_name.trim(),
      shop_type.trim().toLowerCase(),
      store_id.trim(),
      address_1.trim(),
      address_2 ? address_2.trim() : null,
      city.trim(),
      country.trim(),
      pincode.trim(),
      isNonEmptyString(latitude) ? Number(latitude) : null,
      isNonEmptyString(longitude) ? Number(longitude) : null,
      isNonEmptyString(opening_time) ? opening_time.trim() : null,
      isNonEmptyString(closing_time) ? closing_time.trim() : null,
      home_delivery === true || home_delivery === 1 || home_delivery === "1"
        ? 1
        : 0,
      delivery_radius !== undefined &&
      delivery_radius !== null &&
      String(delivery_radius).trim() !== ""
        ? Number(delivery_radius)
        : null,
      terms_accepted === true || terms_accepted === 1 || terms_accepted === "1"
        ? 1
        : 0,
      chemistId,
    ];

    const [result] = await db.query(updateQuery, updateParams);

    if (!result.affectedRows) {
      return res.status(404).json({
        status: false,
        message: "Chemist profile not found",
      });
    }

    /* baad me jarurt pdne pr 
        latitude,
        longitude,
        opening_time,
        closing_time,
        home_delivery,
        delivery_radius,
    
    
    */

    const [rows] = await db.query(
      `SELECT
        id,
        owner_name,
        email,
        role,
        mobile,
        store_name,
        shop_type,
        store_id,
        address_1,
        address_2,
        city,
        country,
        pincode,
        terms_accepted,
        is_profile_completed,
        status,
        rejection_reason,
        created_at,
        updated_at
      FROM chemist_shop_details
      WHERE id = ?
      LIMIT 1`,
      [chemistId],
    );

    return res.status(200).json({
      status: true,
      message: "chemist_shop_details completed successfully",
      data: rows[0],
    });
  } catch (err) {
    console.error("completeChemistBasicDetails Error:", err);
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//================== get chemist profile details  ===========

exports.chemistGetBasicDetails = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    if (!chemistId) {
      return res.status(401).json({
        status: false,
        message: "Try to re-login",
      });
    }

    /* chipa kr rkkha hoon jarurt na pdne pr del kr denge 

        latitude,
        longitude,
        opening_time,
        closing_time,
        home_delivery,
        delivery_radius,
    
    */

    const [rows] = await db.query(
      `SELECT
        id,
        owner_name,
        email,
        role,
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
        rejection_reason,
        is_active,
        is_profile_completed,
        terms_accepted,
        created_at,
        updated_at
      FROM chemist_shop_details
      WHERE id = ?
      LIMIT 1`,
      [chemistId],
    );

    const data = rows[0];

    if (!data) {
      return res.status(404).json({
        status: false,
        message: "Chemist profile not found",
      });
    }

    if (data.status !== "rejected") {
      delete data.rejection_reason;
    }

    return res.status(200).json({
      status: true,
      message: "Profile basic details retrieved successfully",
      data,
    });
  } catch (err) {
    console.error("chemistGetBasicDetails Error:", err);
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//------------------ get complete chemist profile details  ===========
// tmedira123@gmail.com
exports.getDetaildProfile = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    if (!chemistId) {
      return res.status(401).json({
        status: false,
        message: "Try to re-login",
      });
    }

    //  Parallel queries (fast performance)
    /*     const [[basic], [kyc], [licenses], [pharmacists], [bank], [images]] =
      await Promise.all([
        db.query(
          `SELECT  id,
        owner_name,
        email,
        role,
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
        rejection_reason,
        is_active,
        is_profile_completed,
        terms_accepted,
        created_at,
        updated_at
         FROM chemist_shop_details WHERE id = ? LIMIT 1`,
          [chemistId],
        ),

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

    //  Optional: hide rejection reason if not rejected
    if (
      response.basic_details &&
      response.basic_details.status !== "rejected"
    ) {
      delete response.basic_details.rejection_reason;
    } */

    const [[basic], [kyc], [licenses], [pharmacists], [bank], [images]] =
      await Promise.all([
        db.query(
          `SELECT id, owner_name, email, role, mobile, store_name,
                  shop_type, store_id, address_1, address_2, city,
                  country, pincode, status, rejection_reason,
                  is_active, is_profile_completed, terms_accepted,is_mpin,
                  created_at, updated_at
           FROM chemist_shop_details WHERE id = ? LIMIT 1`,
          [chemistId],
        ),

        db.query(
          `SELECT id, full_name, aadhaar_number, pan_number,
                  aadhaar_front, aadhaar_back, pan_file, status
           FROM chemist_kyc WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),

        db.query(
          `SELECT id, license_number, expiry_date, license_file, status
           FROM drug_licenses WHERE chemist_id = ?`,
          [chemistId],
        ),

        db.query(
          `SELECT id, name, registration_number, certificate_file, status
           FROM pharmacists WHERE chemist_id = ?`,
          [chemistId],
        ),

        db.query(
          `SELECT id, account_name, bank_name, account_number, ifsc_code,
                  cancelled_cheque, gst_number, gst_certificate, status
           FROM chemist_bank_gst_statements WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),

        db.query(
          `SELECT id, image_inside, image_outside
           FROM chemist_shop_images WHERE chemist_id = ? LIMIT 1`,
          [chemistId],
        ),
      ]);

    // =========================
    // ALL APPROVED LOGIC
    // =========================
    const shopApproved = basic[0]?.status === "approved";

    const kycApproved = kyc.length > 0 && kyc[0]?.status === "approved";

    const licenseApproved =
      licenses.length > 0 && licenses.every((x) => x.status === "approved");

    const pharmaApproved =
      pharmacists.length > 0 &&
      pharmacists.every((x) => x.status === "approved");

    const bankApproved = bank.length > 0 && bank[0]?.status === "approved";

    const allApproved =
      shopApproved &&
      kycApproved &&
      licenseApproved &&
      pharmaApproved &&
      bankApproved;

    // =========================
    // RESPONSE
    // =========================
    const response = {
      basic_details: basic[0] || null,
      kyc_details: kyc[0] || null,
      drug_licenses: licenses || [],
      pharmacists: pharmacists || [],
      bank_gst_details: bank[0] || null,
      shop_images: images[0] || null,

 

      //  UI can use this to show which sections are pending approval
      missing_sections: {
        shop: !shopApproved,
        kyc: !kycApproved,
        license: !licenseApproved,
        pharmacist: !pharmaApproved,
        bank: !bankApproved,
      },
           //  NEW FIELD
      is_profile_completed:basic[0].is_profile_completed,
      all_approved: allApproved ? 1 : 0,
      is_mpin:basic[0].is_mpin,
   
    };

    // hide rejection reason if not rejected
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

// ============  Logout (token blacklist) =============

exports.logOutChemist = async (req, res) => {
  try {
    const token = req.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Authorization token required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    let expiresAt;

    if (decoded.exp) {
      //  normal case
      expiresAt = new Date(decoded.exp * 1000);
    } else {
      //  fallback (manual expiry 24h)
      expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    await db.query(
      `INSERT INTO blacklist_tokens (user_id, role, token, expires_at)
   VALUES (?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE
   token = VALUES(token),
   expires_at = VALUES(expires_at),
   role = VALUES(role),
   created_at = CURRENT_TIMESTAMP`,
      [decoded.id, decoded.role, token, expiresAt],
    );

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: error.message,
    });
  }
};

// exports.getDetaildProfile = async (req, res) => {
//   try {
//     // const chemistId = req?.chemist?.id;

//     // if (!chemistId) {
//     //   return res.status(401).json({
//     //     status: false,
//     //     message: "Try to re-login",
//     //   });
//     // }

// const [row] = await db.query(
//   `SELECT id, owner_name, email, role, mobile, store_name
//    FROM chemist_shop_details WHERE email = ? LIMIT 1`,
//   ["tmedira123@gmail.com"]
// );

// const chemistId = row[0]?.id;
//     //  Parallel queries (fast performance)

//     const [[basic], [kyc], [licenses], [pharmacists], [bank], [images]] =
//       await Promise.all([
//         db.query(
//           `SELECT id, owner_name, email, role, mobile, store_name,
//                   shop_type, store_id, address_1, address_2, city,
//                   country, pincode, status, rejection_reason,
//                   is_active, is_profile_completed, terms_accepted,is_mpin,
//                   created_at, updated_at
//            FROM chemist_shop_details WHERE id = ? LIMIT 1`,
//           [chemistId],
//         ),

//         db.query(
//           `SELECT id, full_name, aadhaar_number, pan_number,
//                   aadhaar_front, aadhaar_back, pan_file, status
//            FROM chemist_kyc WHERE chemist_id = ? LIMIT 1`,
//           [chemistId],
//         ),

//         db.query(
//           `SELECT id, license_number, expiry_date, license_file, status
//            FROM drug_licenses WHERE chemist_id = ?`,
//           [chemistId],
//         ),

//         db.query(
//           `SELECT id, name, registration_number, certificate_file, status
//            FROM pharmacists WHERE chemist_id = ?`,
//           [chemistId],
//         ),

//         db.query(
//           `SELECT id, account_name, bank_name, account_number, ifsc_code,
//                   cancelled_cheque, gst_number, gst_certificate, status
//            FROM chemist_bank_gst_statements WHERE chemist_id = ? LIMIT 1`,
//           [chemistId],
//         ),

//         db.query(
//           `SELECT id, image_inside, image_outside
//            FROM chemist_shop_images WHERE chemist_id = ? LIMIT 1`,
//           [chemistId],
//         ),
//       ]);

//     // =========================
//     // ALL APPROVED LOGIC
//     // =========================
//     const shopApproved = basic[0]?.status === "approved";

//     const kycApproved = kyc.length > 0 && kyc[0]?.status === "approved";

//     const licenseApproved =
//       licenses.length > 0 && licenses.every((x) => x.status === "approved");

//     const pharmaApproved =
//       pharmacists.length > 0 &&
//       pharmacists.every((x) => x.status === "approved");

//     const bankApproved = bank.length > 0 && bank[0]?.status === "approved";

//     const allApproved =
//       shopApproved &&
//       kycApproved &&
//       licenseApproved &&
//       pharmaApproved &&
//       bankApproved;

//     // =========================
//     // RESPONSE
//     // =========================
//     const response = {
//       basic_details: basic[0] || null,
//       kyc_details: kyc[0] || null,
//       drug_licenses: licenses || [],
//       pharmacists: pharmacists || [],
//       bank_gst_details: bank[0] || null,
//       shop_images: images[0] || null,

//       //  NEW FIELD
//       // all_approved: allApproved ? 1 : 0,

//       //  UI can use this to show which sections are pending approval
//       missing_sections: {
//         shop: !shopApproved,
//         kyc: !kycApproved,
//         license: !licenseApproved,
//         pharmacist: !pharmaApproved,
//         bank: !bankApproved,
//       },
//        is_profile_completed:basic[0].is_profile_completed,
//       all_approved: allApproved ? 1 : 0,
//       is_mpin:basic[0].is_mpin,
//     };

//     // hide rejection reason if not rejected
//     if (
//       response.basic_details &&
//       response.basic_details.status !== "rejected"
//     ) {
//       delete response.basic_details.rejection_reason;
//     }

//     return res.status(200).json({
//       status: true,
//       message: "Detailed profile fetched successfully",
//       data: response,
//     });
//   } catch (err) {
//     console.error("getDetaildProfile Error:", err);
//     return res.status(500).json({
//       status: false,
//       message: err.message,
//     });
//   }
// };
