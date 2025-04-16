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
const { BlockedUsers, MutedUsers, FcmToken, Bestie } = require("../models");

const isProduction =
  process.env.NODE_ENV === "production" || process.env.NODE_ENV === "staging";

exports.getMe = async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findOne({
      where: { userId },
      include: [
        { model: UserProfile, as: "profile" },
        {
          model: Follow,
          as: "followersList",
          attributes: ["followerId"],
          where: { isApproved: true },
          required: false,
        },
        {
          model: Follow,
          as: "followingList",
          attributes: ["followingId"],
          where: { isApproved: true },
          required: false,
        },
        {
          model: BlockedUsers,
          as: "blockedUsers",
          attributes: ["blockedUserId"],
        },
        {
          model: MutedUsers,
          as: "mutedUsers",
          attributes: ["mutedUserId"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const requestedFollows = await Follow.findAll({
      where: { followerId: userId, isApproved: false },
      attributes: ["followingId"],
    });
    const incomingFollowRequests = await Follow.findAll({
      where: { followingId: userId, isApproved: false },
      attributes: ["followerId"],
    });

    const bestiesRaw = await Bestie.findAll({
      where: { userId: userId }, // user ที่เรา add bestie
      attributes: ["bestieId"],
    });

    const userData = {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      profile: user.profile,
      following: user.followingList
        ? user.followingList.map((f) => f.followingId)
        : [],
      followers: user.followersList
        ? user.followersList.map((f) => f.followerId)
        : [],
      requested: requestedFollows
        ? requestedFollows.map((f) => f.followingId)
        : [],
      requestedByOthers: incomingFollowRequests
        ? incomingFollowRequests.map((f) => f.followerId)
        : [],
      blockedUsers: user.blockedUsers
        ? user.blockedUsers.map((b) => b.blockedUserId)
        : [],
      mutedUsers: user.mutedUsers
        ? user.mutedUsers.map((m) => m.mutedUserId)
        : [],
      besties: bestiesRaw.map((b) => b.bestieId) || [],
    };

    res.status(200).json(userData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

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

    // ดึง user พร้อม association ทั้งหมด
    const userWithAssociations = await User.findOne({
      where: { email },
      include: [
        { model: UserProfile, as: "profile" },
        {
          model: Follow,
          as: "followersList",
          attributes: ["followerId"],
          where: { isApproved: true },
          required: false,
        },
        {
          model: Follow,
          as: "followingList",
          attributes: ["followingId"],
          where: { isApproved: true },
          required: false,
        },
        {
          model: BlockedUsers,
          as: "blockedUsers",
          attributes: ["blockedUserId"],
        },
        {
          model: MutedUsers,
          as: "mutedUsers",
          attributes: ["mutedUserId"],
        },
      ],
    });

    const bestiesRaw = await Bestie.findAll({
      where: { userId: userWithAssociations.userId }, // คนที่เรา add bestie ไว้
      attributes: ["bestieId"],
    });

    if (!userWithAssociations) {
      return res.status(404).json({ message: "User not found." });
    }

    if (userWithAssociations.isBanned) {
      return res.status(403).json({
        isBanned: true,
        message: "Your account has been banned.",
        banReason: userWithAssociations.banReason,
        bannedAt: userWithAssociations.bannedAt,
        banDuration: userWithAssociations.banDuration,
      });
    }

    // ตรวจสอบรหัสผ่าน
    const isPasswordValid = await bcrypt.compare(
      password,
      userWithAssociations.password
    );
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid password." });
    }

    // ดึงข้อมูล requested follows และ incoming follow requests เพิ่มเติม
    const requestedFollows = await Follow.findAll({
      where: { followerId: userWithAssociations.userId, isApproved: false },
      attributes: ["followingId"],
    });
    const incomingFollowRequests = await Follow.findAll({
      where: { followingId: userWithAssociations.userId, isApproved: false },
      attributes: ["followerId"],
    });

    // สร้าง access token
    const accessToken = jwt.sign(
      { userId: userWithAssociations.userId, role: userWithAssociations.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // สร้าง refresh token
    const refreshToken = jwt.sign(
      { userId: userWithAssociations.userId, role: userWithAssociations.role },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 วัน

    // สร้าง session สำหรับ user
    await UserSession.create({
      userId: userWithAssociations.userId,
      refreshToken,
      expiresAt,
      deviceInfo: req.headers["user-agent"] || "unknown",
    });

    // ตั้ง cookie สำหรับ refresh token
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // สร้าง userData ที่จะส่งกลับไปยัง FE
    const userData = {
      userId: userWithAssociations.userId,
      email: userWithAssociations.email,
      firstName: userWithAssociations.firstName,
      lastName: userWithAssociations.lastName,
      username: userWithAssociations.username,
      role: userWithAssociations.role,
      profile: userWithAssociations.profile,
      following: userWithAssociations.followingList.map((f) => f.followingId),
      followers: userWithAssociations.followersList.map((f) => f.followerId),
      requested: requestedFollows.map((f) => f.followingId),
      requestedByOthers: incomingFollowRequests.map((f) => f.followerId),
      blockedUsers:
        userWithAssociations.blockedUsers?.map((b) => b.blockedUserId) || [],
      mutedUsers:
        userWithAssociations.mutedUsers?.map((m) => m.mutedUserId) || [],
      besties: bestiesRaw.map((b) => b.bestieId) || [],
    };

    res.status(200).json({
      message: "Login successful",
      accessToken,
      user: userData,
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

    //Check ก่อน
    await ResetPasswordRequest.destroy({ where: { userId: user.userId } });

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
          { userId: decoded.userId, role: decoded.role },
          process.env.JWT_SECRET,
          { expiresIn: "1h" }
        );

        const newRefreshToken = jwt.sign(
          { userId: decoded.userId, role: decoded.role },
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
    const { fcmToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: "No refresh token provided" });
    }

    const session = await UserSession.findOne({ where: { refreshToken } });
    if (!session) {
      return res.status(200).json({ message: "Already logged out" });
    }

    await session.destroy();

    if (fcmToken) {
      await FcmToken.destroy({
        where: { token: fcmToken, userId: session.userId },
      });
      console.log("FCM Token removed from DB:", fcmToken);
    }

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

    if (user.isBanned) {
      return res.status(403).json({
        isBanned: true,
        message: "Your account has been banned.",
        banReason: user.banReason,
        bannedAt: user.bannedAt,
        banDuration: user.banDuration,
      });
    }

    // ดึงข้อมูลโปรไฟล์พร้อม association blockedUsers และ mutedUsers
    const userProfile = await UserProfile.findOne({
      where: { userId: user.userId },
    });

    // ดึงข้อมูล follows, requested follows ตามที่คุณมีอยู่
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

    const bestiesRaw = await Bestie.findAll({
      where: { userId: user.userId }, // คนที่เรา add bestie ไว้
      attributes: ["bestieId"],
    });

    // สร้าง access token และ refresh token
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

    // ดึงข้อมูล blockedUsers และ mutedUsers ผ่าน model ที่ association ใน User model
    // สมมติว่า BlockedUsers และ MutedUsers ได้ถูกเชื่อมโยงกับ User ด้วย alias 'blockedUsers' และ 'mutedUsers'
    const blockedUsersRaw = await BlockedUsers.findAll({
      where: { userId: user.userId },
      attributes: ["blockedUserId"],
    });
    const mutedUsersRaw = await MutedUsers.findAll({
      where: { userId: user.userId },
      attributes: ["mutedUserId"],
    });

    // สร้าง userData ที่รวมข้อมูล blockedUsers และ mutedUsers จริง ๆ จาก DB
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
      blockedUsers: blockedUsersRaw.map((b) => b.blockedUserId) || [],
      mutedUsers: mutedUsersRaw.map((m) => m.mutedUserId) || [],
      besties: bestiesRaw.map((b) => b.bestieId) || [],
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

    if (user.isBanned) {
      return res.status(403).json({
        isBanned: true,
        message: "Your account has been banned.",
        banReason: user.banReason,
        bannedAt: user.bannedAt,
        banDuration: user.banDuration,
      });
    }

    const userProfile = await UserProfile.findOne({
      where: { userId: user.userId },
    });

    // สร้าง access token และ refresh token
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

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await UserSession.create({
      userId: user.userId,
      refreshToken,
      expiresAt,
      deviceInfo: req.headers["user-agent"] || "unknown",
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // ดึงข้อมูล blockedUsers และ mutedUsers สำหรับ user นี้
    const blockedUsersRaw = await BlockedUsers.findAll({
      where: { userId: user.userId },
      attributes: ["blockedUserId"],
    });
    const mutedUsersRaw = await MutedUsers.findAll({
      where: { userId: user.userId },
      attributes: ["mutedUserId"],
    });
    const bestiesRaw = await Bestie.findAll({
      where: { userId: user.userId }, // คนที่เรา add bestie ไว้
      attributes: ["bestieId"],
    });

    const userData = {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      authProvider: user.authProvider,
      profile: userProfile,
      blockedUsers: blockedUsersRaw.map((b) => b.blockedUserId) || [],
      mutedUsers: mutedUsersRaw.map((m) => m.mutedUserId) || [],
      besties: bestiesRaw.map((b) => b.bestieId) || [],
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

exports.facebookRegister = async (req, res) => {
  try {
    const { firstName, lastName, username, dateOfBirth, gender } = req.body;

    const userId = req.user.userId; // req.user มาจาก passport facebook callback -> JWT ที่ FE ส่งมา

    const user = await User.findOne({ where: { userId } });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      return res.status(400).json({ message: "Username is already taken" });
    }

    user.firstName = firstName;
    user.lastName = lastName;
    user.username = username;
    user.dateOfBirth = dateOfBirth;
    user.gender = gender;
    await user.save();

    res.status(200).json({ message: "Facebook user registered successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
