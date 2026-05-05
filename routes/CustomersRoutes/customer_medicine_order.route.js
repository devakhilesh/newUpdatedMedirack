const express = require("express");
const { authMiddlewareCustomer } = require("../../middleware/customerAuth");
const { getOrderMedicinesNorm, getFullOrderDetailsBill } = require("../../controllers/chemists/chemistCustomerManagement/medicine_order.controller");


const router = express.Router()

router.route("/details/:order_id").get(authMiddlewareCustomer, getOrderMedicinesNorm);

router
  .route("/bill_summary/:order_id")
  .get(authMiddlewareCustomer, getFullOrderDetailsBill);


module.exports = router