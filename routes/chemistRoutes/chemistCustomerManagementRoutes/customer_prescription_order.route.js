const express = require("express")
const { authMiddlewareChemist } = require("../../../middleware/chemist")
const { getAllPrescriptionsByCustomerId, getSinglePrescriptionsByPrescriptionId, scanPrescriptionOCR, updatePrescriptionsStatus, getChemistOrderByPrescription } = require("../../../controllers/chemists/chemistCustomerManagement/customer_prescription_order.controller")



const router = express.Router()

router.route("/:customer_id").get(authMiddlewareChemist,getAllPrescriptionsByCustomerId)

router.route("/single/:prescription_id").get(authMiddlewareChemist,getSinglePrescriptionsByPrescriptionId)

router.route("/order/:prescription_id").get(authMiddlewareChemist,getChemistOrderByPrescription)


router.route("/status/:prescription_id").put(authMiddlewareChemist,updatePrescriptionsStatus)

router.route("/ai_ocr/:prescription_id").get(authMiddlewareChemist,scanPrescriptionOCR)




module.exports = router