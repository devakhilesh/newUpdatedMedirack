const express = require("express")
const { googleAndroidLogin } = require("../../controllers/auth/androidLogin.controller")

const router = express.Router()


router.route("/auth/google").post(googleAndroidLogin)
 
  
module.exports = router  