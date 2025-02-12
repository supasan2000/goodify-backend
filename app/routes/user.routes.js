const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");

// POST Mute a user
router.post("/api/users/:mutedUserId/mute", userController.muteUser);

// POST Block a user
router.post("/api/users/:blockedUserId/block", userController.blockUser);

// DELETE Unblock a user
router.delete("/api/users/:blockedUserId/block", userController.unblockUser);

module.exports = router;
