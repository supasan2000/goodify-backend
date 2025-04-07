const express = require("express");
const controller = require("../controllers/auth.controller");
const validateRegister = require("../middleware/validateRegister");
const validateLogin = require("../middleware/validateLogin");
const checkVerified = require("../middleware/checkVerified");
const passport = require("../configs/passport");
const verifyToken = require("../middleware/verifyToken");
const jwt = require("jsonwebtoken");

const router = express.Router();

//Register
router.post("/api/auth/register", validateRegister, controller.register);
//Login
router.post("/api/auth/login", validateLogin, checkVerified, controller.login);
//Forgot Password
router.post("/api/auth/forgot-password", controller.forgotPassword);
//Reset Password
router.put("/api/auth/reset-password", controller.resetPassword);
//Verify Email
router.get("/api/auth/verify-email", controller.verifyEmail);
//Logout
router.post("/api/auth/logout", controller.logout);
//Refresh Token
router.post("/api/auth/refresh", controller.refresh);

//google
router.get(
  "/api/auth/oauth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/api/auth/oauth/google/callback",
  passport.authenticate("google", { session: false }),
  controller.googleCallback
);

//facebook
router.get(
  "/api/auth/oauth/facebook",
  passport.authenticate("facebook", { scope: ["user_photos", "user_birthday"] })
);

router.get(
  "/api/auth/oauth/facebook/callback",
  passport.authenticate("facebook", { session: false }),
  controller.facebookCallback
);

module.exports = router;
