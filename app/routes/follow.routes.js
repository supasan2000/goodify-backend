const express = require("express");
const router = express.Router();
const controller = require("../controllers/follow.controller");
const verifyToken = require("../middleware/verifyToken");

router.post("/api/follow", verifyToken, controller.followUser);
router.delete("/api/follow/:followingId", verifyToken, controller.unfollowUser);
router.post("/api/follow/approve", verifyToken, controller.approveFollow);
router.post("/api/follow/reject", verifyToken, controller.rejectFollow);

module.exports = router;
