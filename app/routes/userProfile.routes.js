const express = require("express");
const router = express.Router();
const userProfileController = require("../controllers/userProfile.controller");
const authenticate = require("../middleware/authenticate");
const checkIfBlocked = require("../middleware/checkIfBlocked");

// 📌 ดึงข้อมูลโปรไฟล์
router.get(
  "/api/users/:userId",
  authenticate,
  checkIfBlocked,
  userProfileController.getUserProfile
);

// 📌 อัปเดตข้อมูลโปรไฟล์ (ต้อง Login)
router.put(
  "/api/users/:userId/personal-information",
  authenticate,
  userProfileController.updatePersonalInformation
);

router.put(
  "/api/users/change-password",
  authenticate,
  userProfileController.changePassword
);

router.put(
  "/api/users/:userId/privacy",
  authenticate,
  userProfileController.updatePrivacy
);

router.post(
  "/api/users/:userId/report",
  authenticate,
  userProfileController.reportProfile
);

module.exports = router;
