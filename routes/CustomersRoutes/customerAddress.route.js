const express = require("express");
const { authMiddlewareCustomer } = require("../../middleware/customerAuth");
const {
  addAddress,
  getAllAddresses,
  updateAddress,
  getSingleAddress,
  setDefaultAddress,
} = require("../../controllers/customers/customerAddress.controller");

const router = express.Router();

router.route("/").post(authMiddlewareCustomer, addAddress);

router.route("/").get(authMiddlewareCustomer, getAllAddresses);

router.route("/:id").get(authMiddlewareCustomer, getSingleAddress);

router.route("/:id").put(authMiddlewareCustomer, updateAddress);

router.route("/set_default/:id").put(authMiddlewareCustomer, setDefaultAddress);

module.exports = router;
