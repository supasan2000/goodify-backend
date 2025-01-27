const cron = require("node-cron");
const UserSession = require("../models/UserSession");
const { Op } = require("sequelize");

function setupCronJobs() {
  cron.schedule("0 0 * * *", async () => {
    console.log("[CRON] Cleaning expired sessions...");
    const now = new Date();
    try {
      await UserSession.destroy({
        where: {
          expiresAt: {
            [Op.lt]: now,
          },
        },
      });
      console.log("[CRON] Done cleaning expired sessions.");
    } catch (err) {
      console.error("Error cleaning expired sessions:", err);
    }
  });
}

module.exports = { setupCronJobs };
