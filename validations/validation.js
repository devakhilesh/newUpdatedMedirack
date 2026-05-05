exports.isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

exports.isValidMobile = (mobile) => /^[6-9]\d{9}$/.test(String(mobile).trim());

exports.isValidPincode = (pincode) => /^\d{6}$/.test(String(pincode).trim());

exports.isValidTime = (time) =>
  /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(time).trim());

exports.isValidLatitude = (lat) => {
  const num = Number(lat);
  return Number.isFinite(num) && num >= -90 && num <= 90;
};

exports.isValidLongitude = (lng) => {
  const num = Number(lng);
  return Number.isFinite(num) && num >= -180 && num <= 180;
};

exports.isValidBoolLike = (value) => {
  return (
    value === true ||
    value === false ||
    value === 0 ||
    value === 1 ||
    value === "0" ||
    value === "1"
  );
};

exports.normalize = (value) => {
  if (value === undefined || value === null) return value;

  if (typeof value === "string") return value.trim();

  return value;
};

//  PAN VALIDATION (Format: ABCDE1234F)
exports.isValidPAN = (pan) => {
  if (!pan) return false;

  const cleanPan = pan.toUpperCase().trim();

  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

  return panRegex.test(cleanPan);
};

// AADHAAR VALIDATION (12 digit)
exports.isValidAadhaar = (aadhaar) => {
  if (!aadhaar) return false;

  const cleanAadhaar = String(aadhaar).replace(/\s+/g, "");

  const aadhaarRegex = /^[0-9]{12}$/;

  return aadhaarRegex.test(cleanAadhaar);
};

// vailid date in YYYY-MM-DD format and should be future date
exports.isValidDate = (dateStr) => {
  if (!dateStr) return false;

  // format check
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  // real date check
  const date = new Date(dateStr);
  return !isNaN(date.getTime());
};

// future date validation
exports.isFutureDate = (dateStr) => {
  if (!dateStr) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0); // normalize

  const inputDate = new Date(dateStr);

  return inputDate > today;
};

// MASK
// const maskAadhaar = (aadhaar) => {
//   if (!aadhaar) return aadhaar;

//   const clean = String(aadhaar).replace(/\s+/g, "");
//   return clean.replace(/(\d{4})\d{4}(\d{4})/, "$1XXXX$2");
// };
