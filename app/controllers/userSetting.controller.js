// controllers/usersetting.controller.js
const UserSetting = require("../models/UserSetting");

// 📌 ดึงข้อมูลการตั้งค่าของผู้ใช้
exports.getUserSettings = async (req, res) => {
  try {
    const userId = req.user.userId;
    const settings = await UserSetting.findOne({ where: { userId } });
    if (!settings) {
      return res.status(404).json({ error: "User settings not found." });
    }
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 📌 อัปเดตการตั้งค่าของผู้ใช้ (รวมถึง notification settings และ language)
exports.updateUserSettings = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log("User ID :", userId);
    console.log("req.body: ", req.body);

    // รับค่าจาก body ตามที่ผู้ใช้ส่งเข้ามา
    const {
      noti_likes,
      noti_comments,
      noti_sharing,
      noti_follow,
      language,
      // ในอนาคตสามารถเพิ่ม field อื่น ๆ ได้อีก
    } = req.body;

    const [updatedRows] = await UserSetting.update(
      { noti_likes, noti_comments, noti_sharing, noti_follow, language },
      { where: { userId } }
    );

    if (updatedRows === 0) {
      return res.status(404).json({ error: "User settings not found." });
    }

    const updatedSettings = await UserSetting.findOne({ where: { userId } });
    res.json(updatedSettings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
