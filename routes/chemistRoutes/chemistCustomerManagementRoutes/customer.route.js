const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const {getSingleCustomerDetails, addOrUpdateChemistCustomer, getChemistCustomers, generateCustomerMessage } = require("../../../controllers/chemists/chemistCustomerManagement/customer.controller");


const router = express.Router();

router.route("/").post(authMiddlewareChemist,addOrUpdateChemistCustomer);

// router.route("/:id").put(authMiddlewareChemist,updateCustomerDetails);

router.route("/gen_message/:cust_uniq_id").get(authMiddlewareChemist,generateCustomerMessage)

router.route("/").get(authMiddlewareChemist,getChemistCustomers);

router.route("/:id").get(authMiddlewareChemist,getSingleCustomerDetails);


module.exports = router;