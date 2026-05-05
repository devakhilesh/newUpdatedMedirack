const db = require("../../../config/db");
const {
  allowedDocTypes,
  validateAndUploadFile,
} = require("../../../utils/fileValidation");
const { normalize, isNonEmptyString } = require("../../../validations/validation");

//======================= update and create api =====================

exports.chemistPharmacistsEditCreate = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    let { name, registration_number } = req.body;

    if (typeof name !== "string" || typeof registration_number !== "string") {
      return res.status(400).json({
        status: false,
        message: "Name and registration number must be strings",
      });
    }

    name = normalize(name);

    registration_number = normalize(registration_number);

    // check empty
    if (!isNonEmptyString(name) || !isNonEmptyString(registration_number)) {
      return res.status(400).json({
        status: false,
        message:
          "Name and registration number are required and must be non-empty strings",
      });
    }

    const files = req.files;

    //  upload

    const certificate_file = await validateAndUploadFile({
      file: files?.certificate_file,
      fieldName: "Certificate File",
      folder: "certificates",
      allowedTypes: allowedDocTypes,
    });

    if (certificate_file.status == false) {
      return res.status(400).json({
        status: false,
        message: certificate_file.message,
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM pharmacists WHERE chemist_id = ?",
      [chemistId],
    );


    if (rows.length > 0) {
      await db.query(
        `UPDATE pharmacists SET name = ?, registration_number = ?, certificate_file = ? WHERE chemist_id = ?`,
        [name, registration_number, certificate_file, chemistId],
      );
    } else {
      await db.query(
        `INSERT INTO pharmacists (chemist_id, name, registration_number, certificate_file) VALUES (?, ?, ?, ?)`,
        [chemistId, name, registration_number, certificate_file],
      );
    } 

    return res.status(200).json({
      status: true,
      message: "Pharmacist Certificate uploaded successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get document details =====================

exports.getChemistPharmacistsSection = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    const [rows] = await db.query(
      `SELECT id,name, registration_number, certificate_file, created_at, updated_at
             FROM pharmacists 
             WHERE chemist_id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No pharmacists found for this chemist",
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
