const db = require("../../../config/db");
const {
  allowedDocTypes,
  validateAndUploadFile,
  allowedImageTypes,
} = require("../../../utils/fileValidation");
const {
  normalize,
  isNonEmptyString,
  isValidAadhaar,
  isValidPAN,
} = require("../../../validations/validation");

//======================= update and create api =====================

exports.chemistKycEditCreate = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    let { full_name, aadhaar_number, pan_number } = req.body;

    if (!full_name || !aadhaar_number || !pan_number) {
      return res.status(400).json({
        status: false,
        message: "Full name, Aadhaar number and PAN number are required",
      });
    }

    if (typeof aadhaar_number !== "string" || typeof pan_number !== "string") {
      return res.status(400).json({
        status: false,
        message: "Aadhaar number and PAN number must be strings",
      });
    }

    if (full_name && typeof full_name !== "string") {
      return res.status(400).json({
        status: false,
        message: "Full name must be a string",
      });
    }

    // pan to upper case

    pan_number = pan_number.toUpperCase();
    full_name = normalize(full_name);
    aadhaar_number = normalize(aadhaar_number);
    pan_number = normalize(pan_number);

    if (!isValidAadhaar(aadhaar_number) || !isValidPAN(pan_number)) {
      return res.status(400).json({
        status: false,
        message: "Invalid Aadhaar number or PAN number format",
      });
    }

    if (!isNonEmptyString(aadhaar_number) || !isNonEmptyString(pan_number)) {
      return res.status(400).json({
        status: false,
        message:
          "Aadhaar number and PAN number are required and must be non-empty strings",
      });
    }

    if (!isNonEmptyString(full_name)) {
      return res.status(400).json({
        status: false,
        message: "Full name must be a non-empty string",
      });
    }

    const files = req.files;

    //  upload
    const aadhaarFrontUrl = await validateAndUploadFile({
      file: files?.aadhaar_front,
      fieldName: "Aadhaar Front",
      folder: "aadhaar",
      allowedTypes: allowedImageTypes,
    });

    if (aadhaarFrontUrl.status == false) {
      return res.status(400).json({
        status: false,
        message: aadhaarFrontUrl.message,
      });
    }

    const aadhaarBackUrl = await validateAndUploadFile({
      file: files?.aadhaar_back,
      fieldName: "Aadhaar Back",
      folder: "aadhaar",
      allowedTypes: allowedImageTypes,
    });

    if (aadhaarBackUrl.status == false) {
      return res.status(400).json({
        status: false,
        message: aadhaarBackUrl.message,
      });
    }

    const panFileUrl = await validateAndUploadFile({
      file: files?.pan_file,
      fieldName: "PAN File",
      folder: "pan",
      allowedTypes: allowedDocTypes,
    });

    if (panFileUrl.status == false) {
      return res.status(400).json({
        status: false,
        message: panFileUrl.message,
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM chemist_kyc WHERE chemist_id = ?",
      [chemistId],
    );
 
    if (rows.length > 0) {
      await db.query(
        `UPDATE chemist_kyc SET full_name = ?, aadhaar_number = ?, pan_number = ?, aadhaar_front = ?, aadhaar_back = ?, pan_file = ? WHERE chemist_id = ?`,
        [
          full_name,
          aadhaar_number,
          pan_number,
          aadhaarFrontUrl,
          aadhaarBackUrl,
          panFileUrl,
          chemistId,
        ],
      );
    } else {
      await db.query(
        `INSERT INTO chemist_kyc (chemist_id, full_name, aadhaar_number, pan_number, aadhaar_front, aadhaar_back, pan_file) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          chemistId,
          full_name,
          aadhaar_number,
          pan_number,
          aadhaarFrontUrl,
          aadhaarBackUrl,
          panFileUrl,
        ],
      );
    }

    return res.status(200).json({
      status: true,
      message: "chemist_kyc uploaded successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get document details =====================

exports.getChemistKycSection = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    const [rows] = await db.query(
      `SELECT id,full_name,aadhaar_number, pan_number, aadhaar_front, aadhaar_back, pan_file, created_at, updated_at
             FROM chemist_kyc 
             WHERE chemist_id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No chemist_kyc found for this chemist",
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
