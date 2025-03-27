// sendPushNotification.js
const admin = require("../configs/firebaseAdmin");
const { getMessaging } = require("firebase-admin/messaging");
const { FcmToken } = require("../models");

async function sendPushNotification(userId, title, body) {
  try {
    // 1. Retrieve FCM tokens for the user
    const tokens = await FcmToken.findAll({
      where: { userId },
      attributes: ["token"],
    });

    if (!tokens.length) {
      console.log("❌ No tokens found for user:", userId);
      return;
    }

    const tokenList = tokens.map((t) => t.token);

    // 2. Create payload for push notification
    const message = {
      tokens: tokenList,
      notification: {
        title,
        body,
      },
      webpush: {
        notification: {
          tag: `like-${Date.now()}-${Math.random()}`, // ✅ ให้ไม่ซ้ำทุกครั้ง
        },
      },
    };

    // 3. Get messaging instance using getMessaging from the messaging module
    const messaging = getMessaging();
    // Use the new API sendForEachMulticast in place of sendMulticast
    const response = await messaging.sendEachForMulticast(message);
    console.log("✅ Push sent:", response.successCount, "success");

    if (response.failureCount > 0) {
      await Promise.all(
        response.responses.map(async (resp, idx) => {
          if (!resp.success) {
            const failedToken = tokenList[idx];
            const errorCode = resp.error?.errorInfo?.code;

            console.warn("❌ Push failed:", errorCode, failedToken);

            // ✅ ลบเฉพาะ token ที่ Firebase แจ้งว่า invalid จริงๆ
            if (errorCode === "messaging/registration-token-not-registered") {
              await FcmToken.destroy({ where: { token: failedToken } });
              console.log("🗑️ Token removed:", failedToken);
            }
          }
        })
      );
    }
  } catch (error) {
    console.error("🔥 Error sending push notification:", error);
  }
}

module.exports = sendPushNotification;
