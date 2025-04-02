// sendPushNotification.js
const admin = require("../configs/firebaseAdmin");
const { getMessaging } = require("firebase-admin/messaging");
const { FcmToken, UserSetting } = require("../models");

async function sendPushNotification(userId, title, body, type) {
  try {
    // ตรวจสอบการตั้งค่าของผู้ใช้ก่อน โดยอิงตามประเภทของ notification
    const userSetting = await UserSetting.findOne({ where: { userId } });
    if (userSetting) {
      switch (type) {
        case "like":
        case "like_comment":
          if (userSetting.noti_likes === false) {
            console.log(
              `Push notifications for likes are disabled for user: ${userId}`
            );
            return;
          }
          break;
        case "comment":
        case "reply":
          if (userSetting.noti_comments === false) {
            console.log(
              `Push notifications for comments are disabled for user: ${userId}`
            );
            return;
          }
          break;
        case "share":
        case "share_comment":
          if (userSetting.noti_sharing === false) {
            console.log(
              `Push notifications for sharing are disabled for user: ${userId}`
            );
            return;
          }
          break;
        case "follow":
        case "request":
          if (userSetting.noti_follow === false) {
            console.log(
              `Push notifications for follow are disabled for user: ${userId}`
            );
            return;
          }
          break;
        default:
          // หากไม่มีเงื่อนไขพิเศษ ให้ดำเนินการต่อ
          break;
      }
    }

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
          tag: `${type}-${Date.now()}-${Math.random()}`, // tag ไม่ซ้ำกันสำหรับแต่ละ noti
        },
      },
    };

    // 3. Get messaging instance using getMessaging from the messaging module
    const messaging = getMessaging();
    const response = await messaging.sendEachForMulticast(message);
    console.log("✅ Push sent:", response.successCount, "success");

    if (response.failureCount > 0) {
      await Promise.all(
        response.responses.map(async (resp, idx) => {
          if (!resp.success) {
            const failedToken = tokenList[idx];
            const errorCode = resp.error?.errorInfo?.code;
            console.warn("❌ Push failed:", errorCode, failedToken);
            // ลบ token ที่ Firebase แจ้งว่าไม่ถูกต้องออกไป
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
