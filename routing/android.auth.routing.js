const express = require("express");
const auth = express();

const androidAuthRoute = require("../routes/auth/android.auth.routes");

auth.use("/android", androidAuthRoute);

module.exports = auth;
