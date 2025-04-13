const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/authenticate");
const userController = require("../controllers/user.controller");

// POST Mute a user
router.post(
  "/api/users/:mutedUserId/mute",
  authenticate,
  userController.muteUser
);

// DELETE Unmute a user
router.delete(
  "/api/users/:mutedUserId/mute",
  authenticate,
  userController.unmuteUser
);

// POST Block a user
router.post(
  "/api/users/:blockedUserId/block",
  authenticate,
  userController.blockUser
);

// DELETE Unblock a user
router.delete(
  "/api/users/:blockedUserId/block",
  authenticate,
  userController.unblockUser
);

router.get(
  "/api/users/:userId/blocked-users",
  authenticate,
  userController.getBlockedUsers
);

router.delete(
  "/api/users/:userId",
  authenticate, // ต้อง login ก่อนลบ
  userController.deleteAccount
);

router.get(
  "/api/users/:userId/muted-users",
  authenticate,
  userController.getMutedUsers
);

router.post(
  "/api/users/:bestieId/bestie",
  authenticate,
  userController.addBestie
);

router.delete(
  "/api/users/:bestieId/bestie",
  authenticate,
  userController.removeBestie
);

router.get(
  "/api/users/:userId/besties",
  authenticate,
  userController.getBestiesByUser
);

module.exports = router;
