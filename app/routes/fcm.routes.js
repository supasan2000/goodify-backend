// routes/fcm.routes.js
const express = require("express");
const router = express.Router();
const fcmController = require("../controllers/fcm.controller");

// 🔐 POST /api/fcm-token
router.post("/api/fcm-token", fcmController.saveFcmToken);

module.exports = router;
