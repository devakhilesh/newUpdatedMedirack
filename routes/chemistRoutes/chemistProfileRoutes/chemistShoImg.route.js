const express = require("express");
const { authMiddlewareChemist } = require("../../../middleware/chemist");
const { getChemistShopImages, chemistShopImagesEditCreate } = require("../../../controllers/chemists/chemistProfileSetup/chemistShopImg.controller");

const router = express.Router();

router
  .route("/shop_images")
  .post(authMiddlewareChemist, chemistShopImagesEditCreate);

router
  .route("/shop_images")
  .get(authMiddlewareChemist, getChemistShopImages);

module.exports = router;
