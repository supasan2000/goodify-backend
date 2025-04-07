const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
require("dotenv").config();
const ResetPasswordRequest = require("../models/ResetPasswordRequest");
const sendEmail = require("../utils/emailService");
const UserSession = require("../models/UserSession");
const UserProfile = require("../models/UserProfile");
const Follow = require("../models/Follow");

const isProduction =
  process.env.NODE_ENV === "production" || process.env.NODE_ENV === "staging";

exports.register = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      username,
      dateOfBirth,
      gender,
    } = req.body;

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already in use." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const verificationToken = crypto.randomBytes(32).toString("hex");

    const defaultProfilePics = [
      "/images/profiles/profile1.png",
      "/images/profiles/profile2.png",
      "/images/profiles/profile3.png",
      "/images/profiles/profile4.png",
      "/images/profiles/profile5.png",
      "/images/profiles/profile6.png",
      "/images/profiles/profile7.png",
      "/images/profiles/profile8.png",
      "/images/profiles/profile9.png",
      "/images/profiles/profile10.png",
      "/images/profiles/profile11.png",
      "/images/profiles/profile12.png",
    ];
    const randomProfilePic =
      defaultProfilePics[Math.floor(Math.random() * defaultProfilePics.length)];

    const backgroundImages = [
      "/images/covers/Cover-blue.png",
      "/images/covers/Cover-green.png",
      "/images/covers/Cover-orange.png",
      "/images/covers/Cover-pink.png",
      "/images/covers/Cover-purple.png",
      "/images/covers/Cover-yellow.png",
    ];
    const randomBackground =
      backgroundImages[Math.floor(Math.random() * backgroundImages.length)];

    const newUser = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      username,
      dateOfBirth,
      gender,
      verificationToken,
    });

    await UserProfile.create({
      userId: newUser.userId,
      bio: "",
      backgroundImage: "",
      profilePic: randomProfilePic,
      backgroundImage: randomBackground,
    });

    const verificationLink = `${process.env.FRONTEND_URL}/register/verify?token=${verificationToken}`;

    await sendEmail(
      email,
      "Verify Your Email",
      `Click the link to verify your email: ${verificationLink}`,
      `<p>Hi ${firstName},</p>
       <p>Click the link below to verify your email:</p>
       <a href="${verificationLink}">${verificationLink}</a>
       <p>If you did not sign up, you can ignore this email.</p>`
    );

    res
      .status(201)
      .json({ message: "User registered successfully", user: newUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    const user = await User.findOne({ where: { verificationToken: token } });
    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token." });
    }

    user.isVerified = true;
    user.verificationToken = null;
    await user.save();

    res.status(200).json({ message: "Email verified successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const following = await Follow.findAll({
      where: { followerId: user.userId, isApproved: true },
      attributes: ["followingId"],
    });

    const followers = await Follow.findAll({
      where: { followingId: user.userId, isApproved: true },
      attributes: ["followerId"],
    });

    const requestedFollows = await Follow.findAll({
      where: { followerId: user.userId, isApproved: false },
      attributes: ["followingId"],
    });

    const incomingFollowRequests = await Follow.findAll({
      where: { followingId: user.userId, isApproved: false },
      attributes: ["followerId"],
    });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid password." });
    }

    const userProfile = await UserProfile.findOne({
      where: { userId: user.userId },
    });

    const accessToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 DAYS

    await UserSession.create({
      userId: user.userId,
      refreshToken,
      expiresAt,
      deviceInfo: req.headers["user-agent"] || "unknown",
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction, //HTTPS => true
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      message: "Login successful",
      accessToken,
      user: {
        userId: user.userId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        role: user.role,
        profile: userProfile,
        following: following.map((f) => f.followingId),
        followers: followers.map((f) => f.followerId),
        requested: requestedFollows.map((f) => f.followingId),
        requestedByOthers: incomingFollowRequests.map((f) => f.followerId),
        blockedUsers: [],
        mutedUsers: [],
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "Email not found." });
    }

    if (user.authProvider !== "local") {
      return res.status(400).json({
        message: `Forgot Password is not available for ${user.authProvider} accounts.`,
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 3600 * 1000);

    await ResetPasswordRequest.create({
      userId: user.userId,
      resetToken,
      expiresAt,
    });

    console.log(`Reset token for ${email}: ${resetToken}`);

    const resetLink = `${process.env.FRONTEND_URL}/forgot/confirmReset?token=${resetToken}`;

    await sendEmail(
      email,
      "Reset Your Password",
      `Here is your password reset link: ${resetLink}`,
      `<p>Hi ${user.firstName},</p>
  <p>Click the link below to reset your password:</p>
  <a href="${resetLink}">${resetLink}</a>
  <p>This link will expire in 1 hour.</p>`
    );

    res.status(200).json({ message: "Reset token sent to your email." });
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    const request = await ResetPasswordRequest.findOne({
      where: { resetToken },
    });
    if (!request || new Date() > request.expiresAt) {
      return res
        .status(400)
        .json({ message: "Invalid or expired reset token." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.update(
      { password: hashedPassword },
      { where: { userId: request.userId } }
    );

    await ResetPasswordRequest.destroy({ where: { resetToken } });

    res.status(200).json({ message: "Password reset successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const session = await UserSession.findOne({ where: { refreshToken } });
    if (!session) {
      return res.status(403).json({ message: "Refresh token is invalid" });
    }

    jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET,
      async (err, decoded) => {
        if (err) {
          return res
            .status(403)
            .json({ message: "Invalid or expired refresh token" });
        }

        const newAccessToken = jwt.sign(
          { userId: decoded.userId },
          process.env.JWT_SECRET,
          { expiresIn: "1h" }
        );

        const newRefreshToken = jwt.sign(
          { userId: decoded.userId },
          process.env.REFRESH_TOKEN_SECRET,
          { expiresIn: "7d" }
        );

        const newExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        session.refreshToken = newRefreshToken;
        session.expiresAt = newExpiresAt;
        await session.save();

        res.cookie("refreshToken", newRefreshToken, {
          httpOnly: true,
          secure: isProduction, //http
          sameSite: isProduction ? "none" : "lax",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
          accessToken: newAccessToken,
        });
      }
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return res.status(400).json({ message: "No refresh token provided" });
    }

    const session = await UserSession.findOne({ where: { refreshToken } });
    if (!session) {
      return res.status(200).json({ message: "Already logged out" });
    }

    await session.destroy();

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    });

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};

exports.googleCallback = async (req, res) => {
  try {
    const user = req.user;

    const userProfile = await UserProfile.findOne({
      where: { userId: user.userId },
    });

    const followingRaw = await Follow.findAll({
      where: { followerId: user.userId, isApproved: true },
      attributes: ["followingId"],
    });

    const followersRaw = await Follow.findAll({
      where: { followingId: user.userId, isApproved: true },
      attributes: ["followerId"],
    });

    const requestedRaw = await Follow.findAll({
      where: { followerId: user.userId, isApproved: false },
      attributes: ["followingId"],
    });

    const incomingRaw = await Follow.findAll({
      where: { followingId: user.userId, isApproved: false },
      attributes: ["followerId"],
    });

    const accessToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 วัน
    await UserSession.create({
      userId: user.userId,
      refreshToken,
      expiresAt,
      deviceInfo: req.headers["user-agent"] || "unknown",
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const userData = {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      profile: userProfile,
      following: followingRaw.map((f) => f.followingId),
      followers: followersRaw.map((f) => f.followerId),
      requested: requestedRaw.map((f) => f.followingId),
      requestedByOthers: incomingRaw.map((f) => f.followerId),
      blockedUsers: [],
      mutedUsers: [],
    };

    const queryParams = new URLSearchParams({
      accessToken,
      user: JSON.stringify(userData),
    });

    res.redirect(
      `${process.env.FRONTEND_URL}/oauth/callback?${queryParams.toString()}`
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.facebookCallback = async (req, res) => {
  try {
    const user = req.user;

    // (ถ้าคุณมี model UserProfile, Follow, หรือสิ่งอื่นๆ ให้รวมข้อมูลตาม Google callback ด้วย)
    const userProfile = await UserProfile.findOne({
      where: { userId: user.userId },
    });

    // สร้าง access token (JWT)
    const accessToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // สร้าง refresh token
    const refreshToken = jwt.sign(
      { userId: user.userId, role: user.role },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // บันทึก session (ตัวอย่างเช่นการบันทึกใน UserSession)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await UserSession.create({
      userId: user.userId,
      refreshToken,
      expiresAt,
      deviceInfo: req.headers["user-agent"] || "unknown",
    });

    // ตั้ง cookie สำหรับ refresh token
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // เตรียมข้อมูลผู้ใช้เพื่อส่งกลับ
    const userData = {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      profile: userProfile,
      // หากมีข้อมูลอื่น ๆ ที่ต้องการส่งกลับ ก็เพิ่มได้ที่นี่
    };

    // สร้าง query parameters สำหรับ redirect ไปที่ frontend
    const queryParams = new URLSearchParams({
      accessToken,
      user: JSON.stringify(userData),
    });

    // เปลี่ยน URL นี้ให้ตรงกับ FRONTEND_URL ของคุณ
    res.redirect(
      `${process.env.FRONTEND_URL}/oauth/callback?${queryParams.toString()}`
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
