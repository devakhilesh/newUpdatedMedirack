const express = require("express");

const app = express();

const cors = require("cors");
const fileUpload = require("express-fileupload");
const cloudinary = require("cloudinary").v2;
const passport = require("./config/passport");
const session = require("express-session");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");

app.use(cors());

app.use(express.json());
app.use(passport.initialize());

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/", // Render ke liye MUST
    limits: { fileSize: 25 * 1024 * 1024 },
  }),
);

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

app.use(
  session({
    secret: "secret123",
    resave: false,
    saveUninitialized: true,
  }),
);
// cron job for blacklisted token cleanup

require("./cronJob/blacklistedTokenCron");

app.use(express.static(path.join(__dirname, "public")));

app.use(expressLayouts);
app.set("layout", "admin/layout");

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use((req, res, next) => {
  res.locals.pageTitle = "Medirack Admin";
  res.locals.activePage = "";
  next();
});

// sample route
app.get("/test", (req, res) => {
  res.send("API running 🚀");
});

app.get("/loginChemist", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

//
// const generateQRCode = require("./qrCode/qrGeneratore");
// testing qr gen 
/* app.get("/generate-qr", async (req, res) => {
  try {
    // const { text } = req.query ;

    const text = "MEDIRACK_CHEMIST_01";

    const qr = await generateQRCode(text);

    res.send(`
      <h2>QR Code</h2>
      <img src="${qr}" />
    `);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "QR generation failed",
    });
  }
}); */
   
//-------- Routes ----

const chemist = require("./routing/chemist.routing");
const admin = require("./routing/admin.routing");

const customer = require("./routing/customer.routing");
const androidAuth = require("./routing/android.auth.routing")

app.use("/", customer);

app.use("/", admin);

app.use("/", chemist); 

app.use("/", androidAuth);

module.exports = app;
