require("dotenv").config();

const app = require("./app");
const { initDB } = require("./config/db");

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log("Server running on port " + PORT);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
  }
})();
