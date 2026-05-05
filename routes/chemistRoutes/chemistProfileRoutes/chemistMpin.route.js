const express = require('express');
const { setMpinChemist, changeMpinChemist, checkMpinChemist, forgotMpinChemist } = require('../../../controllers/chemists/chemistProfileSetup/chemistMpin.controller');
const { authMiddlewareChemist } = require('../../../middleware/chemist');
 
 
const router = express.Router();

// set mpin
router.post("/auth/set-mpin", authMiddlewareChemist, setMpinChemist);
// change mpin
router.post("/auth/change-mpin", authMiddlewareChemist, changeMpinChemist);

//check mpin
router.post("/auth/check-mpin", authMiddlewareChemist, checkMpinChemist);

//forgot mpin
router.post("/auth/forgot-mpin", authMiddlewareChemist, forgotMpinChemist);
// logout 



module.exports = router;