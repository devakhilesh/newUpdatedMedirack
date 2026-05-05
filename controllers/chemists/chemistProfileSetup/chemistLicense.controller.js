const db = require("../../../config/db");
const {
  allowedDocTypes,
  validateAndUploadFile,
} = require("../../../utils/fileValidation");
const {
  normalize,
  isNonEmptyString,
  isValidDate,
  isFutureDate,
} = require("../../../validations/validation");

//======================= update and create api =====================

exports.chemistLicensesEditCreate = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    let { license_number, expiry_date } = req.body;

    if (typeof license_number !== "string" || typeof expiry_date !== "string") {
      return res.status(400).json({
        status: false,
        message: "License number and expiry date must be strings",
      });
    }

    license_number = normalize(license_number);

    expiry_date = normalize(expiry_date);

    // check empty
    if (!isNonEmptyString(license_number) || !isNonEmptyString(expiry_date)) {
      return res.status(400).json({
        status: false,
        message:
          "License number and expiry date are required and must be non-empty strings",
      });
    }

    // validate expiry date format (YYYY-MM-DD)  and also check if it's a valid date it should future date

    if (!isValidDate(expiry_date) || !isFutureDate(expiry_date)) {
      return res.status(400).json({
        status: false,
        message:
          "Expiry date must be in YYYY-MM-DD format and should be a future date",
      });
    }

    const files = req.files;

    //  upload

    const license_file = await validateAndUploadFile({
      file: files?.license_file,
      fieldName: "License File",
      folder: "licenses",
      allowedTypes: allowedDocTypes,
    });

    if (license_file.status == false) {
      return res.status(400).json({
        status: false,
        message: license_file.message,
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM drug_licenses WHERE chemist_id = ?",
      [chemistId],
    );


    if (rows.length > 0) {
      await db.query(
        `UPDATE drug_licenses SET license_number = ?, expiry_date = ?, license_file = ? WHERE chemist_id = ?`,
        [license_number, expiry_date, license_file, chemistId],
      );
    } else {
      await db.query(
        `INSERT INTO drug_licenses (chemist_id, license_number, expiry_date, license_file) VALUES (?, ?, ?, ?)`,
        [chemistId, license_number, expiry_date, license_file],
      );
    }

    return res.status(200).json({
      status: true,
      message: "License uploaded successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get document details =====================

exports.getChemistLicenseSection = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    // console.log("Chemist ID for fetching license:", chemistId);

    const [rows] = await db.query(
      `SELECT id,license_number, expiry_date, license_file, created_at, updated_at
             FROM drug_licenses 
             WHERE chemist_id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No licenses found for this chemist",
      });
    }

    return res.status(200).json({
      status: true,
      data: rows[0],
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
