const cloudinary = require("cloudinary").v2;

const uploadToCloudinary = (filePath, folderName) => {
  return new Promise((resolve, reject) => {
    if (!filePath) {
      return reject(new Error("tempFilePath not found"));
    }

    const stream = cloudinary.uploader.upload_large(
      filePath,
      {
        resource_type: "auto",
        folder: folderName,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    // just to keep stream active; upload_large handles chunking internally
    if (!stream) {
      return reject(new Error("Cloudinary upload stream not created"));
    }
  });
};

// Multiple Image Upload
exports.uploadMultiImages = async (images, folderName) => {
  let imgUrl = [];

  for (let i = 0; i < images.length; i++) {
    try {
      // ✅ SIZE CHECK (free plan safe range)
      if (images[i].size > 20 * 1024 * 1024) {
        throw new Error("Image size should be less than 20MB");
      }

      const filePath = images[i].tempFilePath;

      let result = await uploadToCloudinary(filePath, folderName);

      // console.log("result", result);

      imgUrl.push({
        filename: result.public_id,
        url: result.secure_url,
      });
    } catch (error) {
      console.error(
        `Error uploading image ${i + 1}:`,
        JSON.stringify(error, null, 2),
      );

      imgUrl.push({
        error: true,
        message: error?.message || "Upload failed",
      });
    }
  }

  return imgUrl;
};

// Multiple Image Destroy from Resource
exports.destroyMultiImages = async (images) => {
  if (!images || images.length === 0) {
    return {
      status: true,
      message:
        "No image to delete (handled scenario when previous image not available)",
    };
  }

  let deletedResults = [];

  for (let i = 0; i < images.length; i++) {
    try {
      if (images[i].filename) {
        let result = await cloudinary.uploader.destroy(images[i].filename);

        if (result.result === "ok") {
          deletedResults.push({
            filename: images[i].filename,
            status: "deleted",
          });
        } else {
          deletedResults.push({
            filename: images[i].filename,
            status: "failed",
            message: "Failed to delete image from resource",
          });
        }
      }
    } catch (error) {
      deletedResults.push({
        filename: images[i].filename,
        status: "error",
        message: error.message,
      });
    }
  }

  return {
    status: true,
    message: "Image deletion process complete",
    data: deletedResults,
  };
};

// Single Image Upload
exports.uploadSingleImage = async (image, folderName) => {
  try {
    // ✅ SIZE CHECK
    if (image.size > 20 * 1024 * 1024) {
      return {
        status: false,
        message: "Image size should be less than 20MB",
      };
    }

    const result = await uploadToCloudinary(image.tempFilePath, folderName);

    return {
      status: true,
      message: "Image uploaded successfully",
      data: {
        filename: result.public_id,
        url: result.secure_url,
      },
    };
  } catch (error) {
    console.error("Single Upload Error:", JSON.stringify(error, null, 2));

    return {
      status: false,
      message: "Image upload failed: " + (error?.message || "Unknown error"),
    };
  }
};

// Single Image Destroy
exports.deleteSingleImage = async (image) => {
  try {
    if (!image || !image.filename) {
      return {
        status: false,
        message: "Image filename not found",
      };
    }

    let resourceType = "image";

    if (image.url && image.url.includes("/video/")) {
      resourceType = "video";
    } else if (image.url && image.url.includes("/raw/")) {
      resourceType = "raw";
    }

    const result = await cloudinary.uploader.destroy(image.filename, {
      resource_type: resourceType,
    });

    if (result.result !== "ok") {
      return {
        status: false,
        message: "Image deletion failed",
      };
    }

    console.log(
      "Image deleted successfully result + file Name",
      result,
      image.filename,
    );

    return {
      status: true,
      message: "Image deleted successfully",
    };
  } catch (error) {
    return {
      status: false,
      message: "Image deletion failed: " + error.message,
    };
  }
};
