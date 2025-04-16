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
  "/api/admin/users/:userId/details",
  authenticate,
  isAdmin,
  adminController.getUserDetails
);

module.exports = router;
