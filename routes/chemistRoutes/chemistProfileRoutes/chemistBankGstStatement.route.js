const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {
  getChemistBankGstStatementSection,
  chemistBankGstStatementEditCreate,
} = require("../../../controllers/chemists/chemistProfileSetup/chemistBankGstStatement.controller");
 
const router = express.Router();

router
  .route("/bank_gst_statement")
  .post(authMiddlewareChemist, chemistBankGstStatementEditCreate);

router
  .route("/bank_gst_statement")
  .get(authMiddlewareChemist, getChemistBankGstStatementSection);

module.exports = router;
