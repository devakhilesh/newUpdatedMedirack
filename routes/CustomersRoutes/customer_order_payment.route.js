const express = require("express");
const { authMiddlewareCustomer } = require("../../middleware/customerAuth");
const {
  submitPayment,
  getPaymentDetailsForCustomer,
  orderDeliveryConfirmationByCustomer,
  backOrderTrackingCustomer,
  confirmSingleBackorderMedicineByCustomer,
  confirmAllBackorderMedicinesByCustomer,
} = require("../../controllers/customers/customer_order_payment.controller");
  
const router = express.Router();
 
router
  .route("/:order_id")
  .get(authMiddlewareCustomer, getPaymentDetailsForCustomer);
 
router.route("/:order_id").put(authMiddlewareCustomer, submitPayment);

//================== confirm delivery of medicines by customer ==================

router
  .route("/confirm_delivery/:order_id")
  .put(authMiddlewareCustomer, orderDeliveryConfirmationByCustomer);

// =============== Back order tracking =======

router
  .route("/back_order/:order_id")
  .get(authMiddlewareCustomer, backOrderTrackingCustomer);

// back order delivery confimation

router
  .route("/back_order/delievery_confirm/:medicine_id")
  .put(authMiddlewareCustomer, confirmSingleBackorderMedicineByCustomer);

// bulk confirmation
router
  .route("/back_order/bulk_delievery_confirm/:order_id")
  .put(authMiddlewareCustomer, confirmAllBackorderMedicinesByCustomer);

module.exports = router;
