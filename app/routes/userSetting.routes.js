// routes/usersetting.routes.js
const express = require("express");
const router = express.Router();
const usersettingController = require("../controllers/userSetting.controller");
const authenticate = require("../middleware/authenticate"); // JWT Middleware

// 📌 ดึงข้อมูลการตั้งค่าของผู้ใช้
router.get(
  "/api/user/settings",
  authenticate,
  usersettingController.getUserSettings
);

// 📌 อัปเดตการตั้งค่าของผู้ใช้
router.put(
  "/api/user/settings",
  authenticate,
  usersettingController.updateUserSettings
);

module.exports = router;
