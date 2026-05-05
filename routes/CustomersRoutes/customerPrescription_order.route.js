const express = require("express");
const { authMiddlewareCustomer } = require("../../middleware/customerAuth");
const {
  uploadPrescription,
  reUploadPrescription,
  getAllPrescriptionsByChemist,
  getOrderByPrescription,
  changeAddressOnOrder,
} = require("../../controllers/customers/customerPrescription_order.controller");

const router = express.Router();

router.route("/:chemist_id").post(authMiddlewareCustomer, uploadPrescription);

router
  .route("/re_upload/:id")
  .put(authMiddlewareCustomer, reUploadPrescription);

// get All Prescription

router
  .route("/:chemist_id")
  .get(authMiddlewareCustomer, getAllPrescriptionsByChemist);

// get order

router
  .route("/order/:prescription_id")
  .get(authMiddlewareCustomer, getOrderByPrescription);

// changes order address

router
  .route("/order/:order_id/:address_id")
  .put(authMiddlewareCustomer, changeAddressOnOrder);

module.exports = router;
