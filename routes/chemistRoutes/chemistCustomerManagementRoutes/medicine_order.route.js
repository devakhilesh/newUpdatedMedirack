const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {
  medecineDetails,
  getFullOrderDetailsBill,
  getOrderMedicinesNorm,
  updateOrderMedicine,
  deleteOrderMedicine,
} = require("../../../controllers/chemists/chemistCustomerManagement/medicine_order.controller");

const router = express.Router();

router.route("/:order_id").post(authMiddlewareChemist, medecineDetails);

router
  .route("/bill_summary/:order_id")
  .get(authMiddlewareChemist, getFullOrderDetailsBill);

router.route("/:order_id").get(authMiddlewareChemist, getOrderMedicinesNorm);

router.route("/:medicine_id").put(authMiddlewareChemist, updateOrderMedicine);

router
  .route("/:medicine_id")
  .delete(authMiddlewareChemist, deleteOrderMedicine);
  



module.exports = router;
