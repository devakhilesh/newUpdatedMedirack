const express = require("express");

const chemist = express();
 
const chemistAuth = require("../routes/chemistRoutes/chemistProfileRoutes/chemistAuth.routes");

const chemistDocument = require("../routes/chemistRoutes/chemistProfileRoutes/chemistKyc.route");

const chemistLicense = require("../routes/chemistRoutes/chemistProfileRoutes/chemistLicenses.route");

const chemistPharmacists = require("../routes/chemistRoutes/chemistProfileRoutes/chemistPharmacists.route");

const chemistBankGstStatement = require("../routes/chemistRoutes/chemistProfileRoutes/chemistBankGstStatement.route");

const chemistShopImg = require("../routes/chemistRoutes/chemistProfileRoutes/chemistShoImg.route");

// //mpin
const chemistMpin = require("../routes/chemistRoutes/chemistProfileRoutes/chemistMpin.route");

// customer management route
const chemist_customer = require("../routes/chemistRoutes/chemistCustomerManagementRoutes/customer.route");

const customer_prescription_orderRoute = require("../routes/chemistRoutes/chemistCustomerManagementRoutes/customer_prescription_order.route");
const medicineDetailsOrderRoute = require("../routes/chemistRoutes/chemistCustomerManagementRoutes/medicine_order.route");

const chemistOrderPaymentRoute = require("../routes/chemistRoutes/chemistCustomerManagementRoutes/customer_order_payment.route");

chemist.use("/", chemistAuth);

chemist.use("/chemist", chemistDocument);

chemist.use("/chemist", chemistLicense);

chemist.use("/chemist", chemistPharmacists);

chemist.use("/chemist", chemistBankGstStatement);

chemist.use("/chemist", chemistShopImg);

// //mpin route
chemist.use("/chemist", chemistMpin);

// customer management route
chemist.use("/chemist/customer", chemist_customer);

chemist.use("/chemist/customer/prescription", customer_prescription_orderRoute);

chemist.use("/chemist/customer/medicine", medicineDetailsOrderRoute);

chemist.use("/chemist/order/payment", chemistOrderPaymentRoute);

module.exports = chemist;
  