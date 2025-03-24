// controllers/fcm.controller.js
const FcmToken = require("../models/FcmToken");

exports.saveFcmToken = async (req, res) => {
  try {
    const { userId, token } = req.body;

    if (!userId || !token) {
      return res
        .status(400)
        .json({ message: "userId and token are required." });
    }

    // ตรวจสอบว่า token นี้ของ userId นี้มีอยู่แล้วหรือยัง
    const existing = await FcmToken.findOne({ where: { userId, token } });

    if (!existing) {
      await FcmToken.create({ userId, token });
    }

    return res.status(200).json({ message: "FCM token saved successfully." });
  } catch (error) {
    console.error("Error saving FCM token:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};
