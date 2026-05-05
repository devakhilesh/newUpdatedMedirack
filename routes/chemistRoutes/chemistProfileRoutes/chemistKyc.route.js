const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {
  getChemistKycSection,
  chemistKycEditCreate,
} = require("../../../controllers/chemists/chemistProfileSetup/chemistKyc.controller");
const router = express.Router();

router.route("/kyc").post(authMiddlewareChemist, chemistKycEditCreate);

router.route("/kyc").get(authMiddlewareChemist, getChemistKycSection);

module.exports = router;
