const QRCode = require("qrcode");

const generateQRCode = async (text) => {
  try {
    if (!text) {
      throw new Error("Text is required");
    }
  
    const qr = await QRCode.toDataURL(text, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: "H",
    });

    return qr;
  } catch (error) {
    throw error;
  }
};

module.exports = generateQRCode;
     