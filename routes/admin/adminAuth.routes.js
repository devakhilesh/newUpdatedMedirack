const express = require("express");
const router = express.Router();

const {
  loginPage,
  login,
  dashboard,
  logout,
} = require("../../controllers/admin/adminAuth.controller");

router.get("/login", loginPage);
router.post("/login", login);

// router.get("/dashboard", dashboard);
router.get("/logout", logout);

module.exports = router;