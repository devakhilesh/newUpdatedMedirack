const express = require("express")
const { authMiddlewareCustomer } = require("../../middleware/customerAuth")
const { addOrUpdateCustomerDetails, getMyCustomerDetails, findChemistStoreId } = require("../../controllers/customers/customerDetails.controller")


const router = express.Router()


router.route("/").post(authMiddlewareCustomer,addOrUpdateCustomerDetails)


router.route("/").get(authMiddlewareCustomer, getMyCustomerDetails)


router.route("/chemist/:store_id").get(authMiddlewareCustomer, findChemistStoreId)


module.exports = router