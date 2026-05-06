const express = require("express")
const { authMiddlewareCustomer } = require("../../middleware/customerAuth")
const { addOrUpdateCustomerDetails, getMyCustomerDetails, findChemistStoreId, connectCustomer } = require("../../controllers/customers/customerDetails.controller")


const router = express.Router()



router.route("/connect").post(authMiddlewareCustomer,connectCustomer)

router.route("/complete_profile").put(authMiddlewareCustomer,connectCustomer)



router.route("/").post(authMiddlewareCustomer,addOrUpdateCustomerDetails)


router.route("/").get(authMiddlewareCustomer, getMyCustomerDetails)


router.route("/chemist/:store_id").get(authMiddlewareCustomer, findChemistStoreId)


module.exports = router