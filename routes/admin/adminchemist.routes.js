const express = require("express");
const { renderChemistsPage, getAllChemists, getSingleChemist, updateChemistStatus } = require("../../controllers/admin/adminChemist.controller");

const router = express.Router();

router.get("/chemists", renderChemistsPage); 

router.get("/api/chemists", getAllChemists);
router.get("/api/chemist_single/:id", getSingleChemist);

router.put("/api/chemist_status/:id", updateChemistStatus);




module.exports = router;