const express = require("express");
const { dashboardPage } = require("../../controllers/admin/adminDashboard.controller");
const { getStats } = require("../../controllers/admin/dashboardApis.controller");


const router = express.Router();

router.get("/dashboard", dashboardPage);
router.get("/dashboard/stats", getStats);

module.exports = router;