const express = require("express");
const isAdmin = require("../middleware/isAdmin");
const router = express.Router();
const adminController = require("../controllers/admin.controller");
const authenticate = require("../middleware/authenticate");

router.get(
  "/api/admin/users",
  authenticate,
  isAdmin,
  adminController.getAllUsers
);

router.get(
  "/api/admin/posts",
  authenticate,
  isAdmin,
  adminController.getAllPosts
);

router.get(
  "/api/admin/comments",
  authenticate,
  isAdmin,
  adminController.getAllComments
);

router.get(
  "/api/admin/reports",
  authenticate,
  isAdmin,
  adminController.getAllReports
);

router.get(
  "/api/admin/users/:userId/details",
  authenticate,
  isAdmin,
  adminController.getUserDetails
);

router.put(
  "/api/admin/users/:userId/ban",
  authenticate,
  isAdmin,
  adminController.banUser
);

router.put(
  "/api/admin/users/:userId/delete",
  authenticate,
  isAdmin,
  adminController.deleteUser
);

// router.get(
//   "/api/admin/users/:userId/reports",
//   authenticate,
//   isAdmin,
//   adminController.getReportDetails
// );
module.exports = router;
