const db = require("../../../config/db");
const {
  allowedDocTypes,
  validateAndUploadFile,
  allowedImageTypes,
} = require("../../../utils/fileValidation");
const { normalize, isNonEmptyString } = require("../../../validations/validation");

//======================= update and create api =====================

exports.chemistShopImagesEditCreate = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    const files = req.files;

    //  upload
    // image_inside
    const image_inside = await validateAndUploadFile({
      file: files?.image_inside,
      fieldName: "Image Inside",
      folder: "chemist_images",
      allowedTypes: allowedImageTypes,
    });

    if (image_inside.status == false) {
      return res.status(400).json({
        status: false,
        message: image_inside.message,
      });
    }

    // outside_image
    const image_outside = await validateAndUploadFile({
      file: files?.image_outside,
      fieldName: "Image Outside",
      folder: "chemist_images",
      allowedTypes: allowedImageTypes,
    });

    if (image_outside.status == false) {
      return res.status(400).json({
        status: false,
        message: image_outside.message,
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM chemist_shop_images WHERE chemist_id = ?",
      [chemistId],
    );

    if (rows.length > 0) {
      await db.query(
        `UPDATE chemist_shop_images SET image_inside =?,
            image_outside = ?
         WHERE chemist_id = ?`,
        [image_inside, image_outside, chemistId],
      );
    } else {
      await db.query(
        `INSERT INTO chemist_shop_images (chemist_id, image_inside, image_outside) VALUES (?, ?, ?)`,
        [chemistId, image_inside, image_outside],
      );
    }

    return res.status(200).json({
      status: true,
      message: "Shop images uploaded successfully",
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};

//======================== get document details =====================

exports.getChemistShopImages = async (req, res) => {
  try {
    const chemistId = req?.chemist?.id;

    const [rows] = await db.query(
      `SELECT id, image_inside, image_outside, created_at
             FROM chemist_shop_images 
             WHERE chemist_id = ?`,
      [chemistId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: false,
        message: "No shop images found for this chemist",
      });
    }

    return res.status(200).json({
      status: true,
      data: rows[0],
    });
  } catch (err) {
    return res.status(500).json({
      status: false,
      message: err.message,
    });
  }
};
