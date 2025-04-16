const cron = require("node-cron");
const UserSession = require("../models/UserSession");
const { Op } = require("sequelize");
const { User } = require("../models");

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

      // ลบผู้ใช้ที่ isActive = false และถูกปิดมาเกิน 60 วัน
      const sixtyDaysAgo = new Date(now - 60 * 24 * 60 * 60 * 1000);

      const deleted = await User.destroy({
        where: {
          isActive: false,
          deactivatedAt: {
            [Op.lt]: sixtyDaysAgo,
          },
        },
      });

      const usersToUnban = await User.findAll({
        where: {
          isBanned: true,
          banDuration: {
            [Op.ne]: null,
            [Op.not]: 0,
          },
          bannedAt: {
            [Op.lte]: new Date(now - 24 * 60 * 60 * 1000),
          },
        },
      });

      for (const user of usersToUnban) {
        const bannedDate = new Date(user.bannedAt);
        const unbanDate = new Date(bannedDate);
        unbanDate.setDate(unbanDate.getDate() + user.banDuration);

        if (unbanDate <= now) {
          user.isBanned = false;
          user.banReason = null;
          user.bannedAt = null;
          user.banDuration = null;
          await user.save();
          console.log(`[CRON] Unbanned userId ${user.userId}`);
        }
      }

      console.log(`[CRON] Deleted ${deleted} inactive users.`);
    } catch (err) {
      console.error("Error in cron job:", err);
    }
  });
}

module.exports = { setupCronJobs };
