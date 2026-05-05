const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {
  setChemistPayment,
  verifyPayment,
  rejectPayment,
  getOrderPayment,
  orderDeliveryConfirmationByChemist,
  getBackorderMedicinesByChemist,
  updateBackorderMedicineStatusByChemist,
  bulkUpdateBackorderStatusByChemist,
  markBackorderOutForDelivery,
} = require("../../../controllers/chemists/chemistCustomerManagement/customer_order_payment.controller");

const router = express.Router();

router.route("/:order_id").post(authMiddlewareChemist, setChemistPayment);

router.route("/:order_id").get(authMiddlewareChemist, getOrderPayment);

router.route("/verify/:order_id").put(authMiddlewareChemist, verifyPayment);

router.route("/reject/:order_id").put(authMiddlewareChemist, rejectPayment);

//============== order delievery confirmation ==================
router
  .route("/delievery_confirm/:order_id")
  .put(authMiddlewareChemist, orderDeliveryConfirmationByChemist);

//=================== Back order Tracking =====================

router
  .route("/back_order/:order_id")
  .get(authMiddlewareChemist, getBackorderMedicinesByChemist);

//==================== backorder medicine status update by chemist ======

router
  .route("/back_order_status/:medicine_id")
  .put(authMiddlewareChemist, updateBackorderMedicineStatusByChemist);

//================= bulk update status of backorder medicines by chemist ==========

router
  .route("/back_order_bulk_status")
  .put(authMiddlewareChemist, bulkUpdateBackorderStatusByChemist);

//=============== Mark out for delievery ===============

router
  .route("/out_for_delievery/:medicine_id")
  .put(authMiddlewareChemist, markBackorderOutForDelivery);

module.exports = router;
