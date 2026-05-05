const express = require("express");
const admin = express.Router();

const adminRoutes = require("../routes/admin/adminAuth.routes");

const dashboardRoutes = require("../routes/admin/adminDashboard.routes");

const chemistRoutes = require("../routes/admin/adminchemist.routes");

admin.use("/admin", adminRoutes);
admin.use("/admin", dashboardRoutes);
admin.use("/admin", chemistRoutes);

module.exports = admin;