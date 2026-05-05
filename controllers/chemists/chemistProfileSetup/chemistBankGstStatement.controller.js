const db = require("../../../config/db");
const {
  allowedDocTypes,
  validateAndUploadFile,
} = require("../../../utils/fileValidation");
const { normalize, isNonEmptyString } = require("../../../validations/validation");

//======================= update and create api =====================

exports.chemistBankGstStatementEditCreate = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    let { account_name, bank_name, account_number, ifsc_code, gst_number } =
      req.body;

    if (
      !account_name ||
      !bank_name ||
      !account_number ||
      !ifsc_code ||
      !gst_number
    ) {
      return res.status(400).json({
        status: false,
        message:
          "Account name, bank name, account number, IFSC code and GST number are required",
      });
    }

    if (
      typeof account_number !== "string" ||
      typeof ifsc_code !== "string" ||
      typeof gst_number !== "string" ||
      typeof bank_name !== "string"
    ) {
      return res.status(400).json({
        status: false,
        message:
          "Account number, IFSC code, GST number and bank name must be strings",
      });
    }

    if (account_name && typeof account_name !== "string") {
      return res.status(400).json({
        status: false,
        message: "Account name must be a string",
      });
    }

    // pan to upper case

    account_name = normalize(account_name);
    account_number = normalize(account_number);
    ifsc_code = normalize(ifsc_code);
    gst_number = normalize(gst_number);
    bank_name = normalize(bank_name);

    if (
      !isNonEmptyString(account_name) ||
      !isNonEmptyString(bank_name) ||
      !isNonEmptyString(account_number) ||
      !isNonEmptyString(ifsc_code) ||
      !isNonEmptyString(gst_number)
    ) {
      return res.status(400).json({
        status: false,
        message:
          "Account name, bank name, account number, IFSC code and GST number are required",
      });
    }

    // gst validation
    if (
      isNonEmptyString(gst_number) &&
      !/^[0-9A-Z]{15}$/.test(gst_number.trim().toUpperCase())
    ) {
      return res.status(400).json({
        status: false,
        message: "Enter a valid 15-character GST number",
      });
    }
    // check unique gst number except for current chemist
    const [gstExists] = await db.query(
      "SELECT id FROM chemist_bank_gst_statements WHERE gst_number = ? AND chemist_id != ? LIMIT 1",
      [gst_number.trim().toUpperCase(), chemistId],
    );

    if (gstExists.length > 0) {
      return res.status(409).json({
        status: false,
        message: "GST number already exists",
      });
    }

    const files = req.files;

    //  upload
    const cancelled_chequeUrl = await validateAndUploadFile({
      file: files?.cancelled_cheque,
      fieldName: "Cancelled Cheque",
      folder: "cancelled_cheque",
      allowedTypes: allowedDocTypes,
    });

    if (cancelled_chequeUrl.status == false) {
      return res.status(400).json({
        status: false,
        message: cancelled_chequeUrl.message,
      });
    }

    const gst_certificateUrl = await validateAndUploadFile({
      file: files?.gst_certificate,
      fieldName: "GST Certificate",
      folder: "gst",
      allowedTypes: allowedDocTypes,
    });

    if (gst_certificateUrl.status == false) {
      return res.status(400).json({
        status: false,
        message: gst_certificateUrl.message,
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM chemist_bank_gst_statements WHERE chemist_id = ?",
      [chemistId],
    );

    // exists / create / update

    if (rows.length > 0) {
      await db.query(
        `UPDATE chemist_bank_gst_statements SET account_name = ?, bank_name = ?, account_number = ?, ifsc_code = ?, gst_number = ?, cancelled_cheque = ?, gst_certificate = ? WHERE chemist_id = ?`,
        [
          account_name,
          bank_name,
          account_number,
          ifsc_code,
          gst_number,
          cancelled_chequeUrl,
          gst_certificateUrl,
          chemistId,
        ],
      );
    } else {
      await db.query(
        `INSERT INTO chemist_bank_gst_statements (chemist_id, account_name, bank_name, account_number, ifsc_code, gst_number, cancelled_cheque, gst_certificate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          chemistId,
          account_name,
          bank_name,
          account_number,
          ifsc_code,
          gst_number,
          cancelled_chequeUrl,
          gst_certificateUrl,
        ],
      );
    }
    return res.status(200).json({
      status: true,
      message: "chemist_bank_gst_statements uploaded successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get document details =====================

exports.getChemistBankGstStatementSection = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    const [rows] = await db.query(
      `SELECT id, account_name, bank_name, account_number, ifsc_code, gst_number, cancelled_cheque, gst_certificate, created_at, updated_at
             FROM chemist_bank_gst_statements 
             WHERE chemist_id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No chemist_bank_gst_statements found for this chemist",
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
