const express = require("express");
const router = express.Router();
const controller = require("../controllers/follow.controller");
const authenticate = require("../middleware/authenticate");

router.post("/api/follow", authenticate, controller.followUser);

router.delete(
  "/api/follow/:followingId",
  authenticate,
  controller.unfollowUser
);

router.post("/api/follow/approve", authenticate, controller.approveFollow);

router.post("/api/follow/reject", authenticate, controller.rejectFollow);

router.get(
  "/api/followers/:userId",
  authenticate,
  controller.getFollowersByUserId
);

router.get(
  "/api/following/:userId",
  authenticate,
  controller.getFollowingByUserId
);

module.exports = router;
