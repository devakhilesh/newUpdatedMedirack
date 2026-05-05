const { uploadSingleImage } = require("./fileUpload");

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/jpg",
  "image/webp",
];
const allowedPdfTypes = ["application/pdf"];
const allowedDocTypes = [...allowedImageTypes, ...allowedPdfTypes];

const getFileTypeLabel = (allowedTypes) => {
  if (!allowedTypes) return "valid file";

  const isImage = allowedTypes.some((type) => allowedImageTypes.includes(type));
  const isPdf = allowedTypes.includes("application/pdf");

  if (isImage && isPdf) return "image or PDF";
  if (isImage) return "image";
  if (isPdf) return "PDF";

  return "valid file";
};

const validateAndUploadFile = async ({
  file,
  fieldName,
  folder = "uploads",
  allowedTypes = allowedDocTypes,
  isRequired = true,
  maxSizeMB = 5,
}) => {
  if (!file) {
    if (isRequired) {
      return {
        status: false,
        message: `${fieldName} file is required`,
      };
    }
  }

  if (Array.isArray(file)) {
    return {
      status: false,
      message: `Only one ${fieldName} file allowed`,
    };
  }

    if (typeof file === "object" && file?.length > 1) {
    return {
      status: false,
      message: `Only one ${fieldName} file allowed`,
    };
  }

// if is in array not alloeed 



  //  type check
  if (!allowedTypes.includes(file.mimetype)) {
    return {
      status: false,
      message: `${fieldName} must be ${getFileTypeLabel(allowedTypes)}`,
    };
  }

  //  size check
  const maxSize = maxSizeMB * 1024 * 1024;
  if (file.size > maxSize) {
    return {
      status: false,
      message: `${fieldName} must be less than ${maxSizeMB}MB`,
    };
  }

  const upload = await uploadSingleImage(file, folder);

  if (!upload?.status) {
    return {
      status: false,
      message: `${fieldName} upload failed`,
    };
  }

//   console.log(
//     `${fieldName} uploaded successfully:`,
//     upload.data.url,
//     upload.data,
//   );

  return upload.data.url;
};

module.exports = {
  validateAndUploadFile,
  allowedImageTypes,
  allowedPdfTypes,
  allowedDocTypes,
};
