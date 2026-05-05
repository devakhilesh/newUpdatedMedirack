const express = require("express");
const router = express.Router();
const passport = require("passport");
const {
  googleCallback,
  completeChemistBasicDetails,
  chemistGetBasicDetails,
  getDetaildProfile,
  logOutChemist,
} = require("../../../controllers/chemists/chemistProfileSetup/chemistAuth.controller");
const { authMiddlewareChemist } = require("../../../middleware/chemist");

// redirecting to google
router.get(
  "/auth/google",
  passport.authenticate("chemist-google", { scope: ["profile", "email"] }),
);

// callback url for passportjs
router.get(
  "/auth/google/callback",
  passport.authenticate("chemist-google", { session: false }),
  googleCallback,
);

router
  .route("/auth/complete_basic_details")
  .put(authMiddlewareChemist, completeChemistBasicDetails);

router
  .route("/auth/basic_details")
  .get(authMiddlewareChemist, chemistGetBasicDetails);

// get all section in detail

router.route("/auth/profile").get(
  authMiddlewareChemist,
   getDetaildProfile);

// logout chemist

router.route("/auth/logout").post(authMiddlewareChemist, logOutChemist);

module.exports = router;
