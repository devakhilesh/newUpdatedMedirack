const express = require('express');
const { authMiddlewareChemist } = require('../../../middleware/chemist');
const { chemistLicensesEditCreate, getChemistLicenseSection } = require('../../../controllers/chemists/chemistProfileSetup/chemistLicense.controller');
const router = express.Router();


router.route("/licenses").post(authMiddlewareChemist,chemistLicensesEditCreate)

router.route("/licenses").get(authMiddlewareChemist,getChemistLicenseSection)

module.exports = router;