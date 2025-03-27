// routes/notification.routes.js
const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notification.controller");
const authenticate = require("../middleware/authenticate"); // JWT Middleware

// 📌 ดึง notification ของผู้ใช้ (สามารถ filter ด้วย query ?status=unread / read)
router.get(
  "/api/notifications",
  authenticate,
  notificationController.getUserNotifications
);

// 📌 อัปเดตว่าอ่าน notification ทั้งหมดแล้ว
router.put(
  "/api/notifications/mark-all-read",
  authenticate,
  notificationController.markAllAsRead
);

// 📌 อัปเดตเฉพาะ notification หนึ่งรายการ
router.put(
  "/api/notifications/:id/mark-read",
  authenticate,
  notificationController.markOneAsRead
);

// 📌 ลบ notification รายการเดียว
router.delete(
  "/api/notifications/:id",
  authenticate,
  notificationController.deleteNotification
);

module.exports = router;
