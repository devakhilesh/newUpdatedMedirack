const express = require("express");
const passport = require("passport");
const {
  customerGoogleCallback,
  setMpin,
  changeMpin,
  logoutCustomer,
  checkMpin,
  forgotMpin,
} = require("../../controllers/customers/customerAuth.controller");
const { authMiddlewareCustomer } = require("../../middleware/customerAuth");
const router = express.Router();

// redirect to Google

router.get(
  "/auth/google",
  passport.authenticate("customer-google", {
    scope: ["profile", "email"],
  }),
);

// CALLBACK
router.get(
  "/auth/google/callback",
  passport.authenticate("customer-google", {
    session: false,
  }),
  customerGoogleCallback,
);

// set mpin
router.post("/auth/set-mpin", authMiddlewareCustomer, setMpin);
// change mpin
router.post("/auth/change-mpin", authMiddlewareCustomer, changeMpin);

//check mpin
router.post("/auth/check-mpin", authMiddlewareCustomer, checkMpin);

//forgot mpin
router.post("/auth/forgot-mpin", authMiddlewareCustomer, forgotMpin);
// logout 
router.post("/auth/logout", authMiddlewareCustomer,logoutCustomer)


module.exports = router;
