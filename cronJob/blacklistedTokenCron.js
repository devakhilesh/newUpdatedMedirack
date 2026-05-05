const cron = require("node-cron");
const db = require("../config/db");

// run every one hour   

cron.schedule("0 * * * *", async () => {
  try {
    const [result] = await db.query(
      `DELETE FROM blacklist_tokens WHERE expires_at <= NOW()`,
    );

    console.log(
      `[Blacklist Cleanup] Deleted expired tokens: ${result.affectedRows}`,
    );
  } catch (error) {
    console.error("[Blacklist Cleanup] Error:", error.message);
  }
});
 