const admin = require("../configs/firebaseAdmin");
const { FcmToken } = require("../models");

async function sendPushNotification(userId, title, body) {
  try {
    // ✅ 1. ค้นหา FCM Token ทั้งหมดของผู้ใช้
    const tokens = await FcmToken.findAll({
      where: { userId },
      attributes: ["token"],
    });

    if (!tokens.length) {
      console.log("❌ No tokens found for user:", userId);
      return;
    }

    const tokenList = tokens.map((t) => t.token);

    // ✅ 2. สร้าง payload
    const message = {
      notification: {
        title,
        body,
      },
      tokens: tokenList,
    };

    // ✅ 3. ส่ง Noti
    const response = await admin.messaging().sendMulticast(message);
    console.log("✅ Push sent:", response.successCount, "success");

    if (response.failureCount > 0) {
      console.warn("⚠️ Some tokens failed:", response.responses);
    }
  } catch (error) {
    console.error("🔥 Error sending push notification:", error);
  }
}

module.exports = sendPushNotification;
