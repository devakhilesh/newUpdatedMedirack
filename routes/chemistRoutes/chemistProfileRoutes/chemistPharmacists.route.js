const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {
  getChemistPharmacistsSection,
  chemistPharmacistsEditCreate,
} = require("../../../controllers/chemists/chemistProfileSetup/chemistPharmacists.controller");

const router = express.Router();

router
  .route("/pharmacists")
  .post(authMiddlewareChemist, chemistPharmacistsEditCreate);

router
  .route("/pharmacists")
  .get(authMiddlewareChemist, getChemistPharmacistsSection);

module.exports = router;
