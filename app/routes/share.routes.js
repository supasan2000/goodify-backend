const express = require("express");
const router = express.Router();
const shareController = require("../controllers/share.controller");

// ✅ Toggle แชร์ (รองรับทั้ง Post และ Comment)
router.post("/api/shares/toggle", shareController.toggleShare);

router.post("/api/shares/toggle/comment", shareController.toggleCommentShare);

// ✅ ดึงสถานะการแชร์และจำนวนแชร์ (สำหรับ Post หรือ Comment)
router.get("/api/shares/status", shareController.getShareStatus);

router.get(
  "/api/shares/comments/:userId",
  shareController.getSharedCommentsByUser
);

module.exports = router;
