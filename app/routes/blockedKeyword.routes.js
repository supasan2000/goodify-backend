const express = require("express");
const authenticate = require("../middleware/authenticate");
const router = express.Router();
const blockedKeywordController = require("../controllers/blockedKeyword.controller");

// GET keyword ทั้งหมดของ user
router.get(
  "/api/blocked-keywords/:userId",
  authenticate,
  blockedKeywordController.getBlockedKeywordsByUserId
);

// POST เพิ่ม keyword
router.post(
  "/api/blocked-keywords",
  authenticate,
  blockedKeywordController.createBlockedKeyword
);

// DELETE ลบ keyword
router.delete(
  "/api/blocked-keywords/:id",
  authenticate,
  blockedKeywordController.deleteBlockedKeyword
);

module.exports = router;
