/* const OpenAI = require("openai");
const axios = require("axios");

const client = new OpenAI({
  baseURL: "https://api.tokenfactory.nebius.com/v1/",
  apiKey: process.env.NEBIUS_API_KEY,
});

// 🔄 Convert image URL → base64
const imageUrlToBase64 = async (url) => {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
  });

  const base64 = Buffer.from(response.data, "binary").toString("base64");

  // detect mime type (default png)
  const contentType = response.headers["content-type"] || "image/png";

  return `data:${contentType};base64,${base64}`;
};

// 🔍 Validate medicine name
const isValidMedicine = (name) => {
  if (!name) return false;

  const lower = name.toLowerCase();

  if (lower.includes("unclear")) return false;
  if (lower.includes("uss")) return false;
  if (name.length > 50) return false;

  return true;
};

// 🔁 Remove duplicates
const removeDuplicates = (medicines) => {
  const seen = new Set();

  return medicines.filter((m) => {
    const key = m.medicine_name?.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// 🔥 MAIN OCR FUNCTION
async function extractMedicinesFromPrescription(imageUrl) {
  try {
    // 👉 STEP 1: Convert URL → base64
    const base64Image = await imageUrlToBase64(imageUrl);

    const SYSTEM_PROMPT = `
You are a STRICT medical OCR system.

Extract ONLY medicines that are clearly visible.

STRICT RULES:
- DO NOT guess medicine names
- If unclear → return "unclear"
- DO NOT create fake names
- Ignore non-medicine text
- Prefer real medicine names only (e.g., Paracetamol, Amoxicillin)
- If not at least 80% confident → return "unclear"
- Do NOT repeat medicines

Return ONLY valid JSON.

Format:
{
  "medicines": [
    {
      "medicine_name": "",
      "salt": "unknown",
      "quantity": null,
      "status": "PRESCRIBED",
      "notes": ""
    }
  ]
}
`;

    // 👉 STEP 2: Send to Vision Model
    const response = await client.chat.completions.create({
      model: "Qwen/Qwen2.5-VL-72B-Instruct",
      temperature: 0,
      top_p: 0.1,
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract medicine details from this prescription image.",
            },
            {
              type: "image_url",
              image_url: {
                url: base64Image, // ✅ base64 used here
              },
            },
          ],
        },
      ],
    });

    const rawText = response.choices[0].message.content;

    // 🧠 Safe JSON parse
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : { medicines: [] };
    }

    // 🧹 Clean data
    let medicines = parsed.medicines || [];

    medicines = medicines.filter((m) =>
      isValidMedicine(m.medicine_name)
    );

    medicines = removeDuplicates(medicines);

    return { medicines };

  } catch (error) {
    console.error("OCR Error:", error.message);

    return {
      medicines: [],
      error: error.message,
    };
  }
}

module.exports = {
  extractMedicinesFromPrescription,
}; */



const OpenAI = require("openai");
const axios = require("axios");

const client = new OpenAI({
  baseURL: "https://api.tokenfactory.nebius.com/v1/",
  apiKey: process.env.NEBIUS_API_KEY,
});

/**
 * URL ko base64 mein convert karne ka function
 */
const imageUrlToBase64 = async (url) => {
  try {
    const response = await axios.get(url, { responseType: "arraybuffer" });
    const base64 = Buffer.from(response.data, "binary").toString("base64");
    const contentType = response.headers["content-type"] || "image/png";
    return `data:${contentType};base64,${base64}`;
  } catch (error) {
    throw new Error(`Image conversion failed: ${error.message}`);
  }
};

/**
 * Garbage values filter karne ke liye validation
 */
const isValidMedicine = (name) => {
  if (!name || typeof name !== 'string') return false;
  const lower = name.toLowerCase();
  const blacklist = ["unclear", "uss", "doe", "prescription", "form", "date", "hospital"];
  
  if (blacklist.some(word => lower.includes(word))) return false;
  if (name.length < 3 || name.length > 60) return false;
  
  return true;
};

/**
 * Duplicate entries remove karne ke liye
 */
const removeDuplicates = (medicines) => {
  const seen = new Set();
  return medicines.filter((m) => {
    const key = m.medicine_name?.toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/**
 * MAIN OCR FUNCTION
 */
async function extractMedicinesFromPrescription(imageUrl) {
  try {
    const base64Image = await imageUrlToBase64(imageUrl);

    const SYSTEM_PROMPT = `
You are a Professional Pharmacist & OCR Expert. 
Extract medicine details from the image with high precision.

SECTIONS TO MAP:
1. Inscription: Core medicine names (e.g., "Belladonna", "Amphojel").
2. Subscription: Quantities (e.g., "15ml", "120ml").
3. Signa: Dosage instructions (e.g., "5ml t.i.d a.c.").

STRICT RULES:
- Correct common handwriting OCR errors (e.g., if it looks like "Amphiglycod" but "Amphojel" is a valid medicine, use "Amphojel").
- Identify the 'salt' (active ingredient) for each medicine.
- Extract frequency and timing in 'dosage_instruction'.
- If a value is missing, use "not specified".
- Return ONLY valid JSON.

JSON Structure:
{
  "medicines": [
    {
      "medicine_name": "String",
      "salt": "String",
      "quantity": "String",
      "dosage_instruction": "String",
      "status": "PRESCRIBED",
      "notes": "String"
    }
  ]
}
`;

    const response = await client.chat.completions.create({
      model: "Qwen/Qwen2.5-VL-72B-Instruct",
      temperature: 0.1, // Precision ke liye low temperature
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Analyze this prescription and extract all medicines in JSON format." },
            { type: "image_url", image_url: { url: base64Image } },
          ],
        },
      ],
      response_format: { type: "json_object" }
    });

    const rawContent = response.choices[0].message.content;
    let parsedData = JSON.parse(rawContent);

    // Data Cleaning
    let finalMedicines = (parsedData.medicines || [])
      .filter(m => isValidMedicine(m.medicine_name))
      .map(m => ({
        ...m,
        medicine_name: m.medicine_name.trim(),
        salt: m.salt || "unknown"
      }));

    return {
      status: true,
      medicines: removeDuplicates(finalMedicines)
    };

  } catch (error) {
    console.error("OCR Execution Error:", error.message);
    return {
      status: false,
      medicines: [],
      error: error.message
    };
  }
}

module.exports = { extractMedicinesFromPrescription };