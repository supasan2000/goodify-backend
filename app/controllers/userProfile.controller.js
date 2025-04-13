const {
  User,
  UserProfile,
  BlockedUsers,
  MutedUsers,
  Follow,
  ReportedProfiles,
} = require("../models");
const bcrypt = require("bcrypt");

exports.getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findOne({
      where: { userId },
      include: [
        {
          model: UserProfile,
          as: "profile",
          attributes: ["bio", "profilePic", "backgroundImage", "isPrivate"],
        },
        {
          model: Follow,
          as: "followersList",
          attributes: ["followerId"],
          where: { isApproved: true }, // ✅ เพิ่มตรงนี้
          required: false, // ✅ ป้องกัน error ถ้าไม่มี followers
        },
        {
          model: Follow,
          as: "followingList",
          attributes: ["followingId"],
          where: { isApproved: true }, // ✅ เพิ่มตรงนี้
          required: false, // ✅ ป้องกัน error ถ้าไม่มี followers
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
      return res.status(404).json({ message: "User not found" });
    }

    const followers = user.followersList
      ? user.followersList.map((f) => f.followerId)
      : [];
    const following = user.followingList
      ? user.followingList.map((f) => f.followingId)
      : [];

    const formattedProfile = {
      userId: user.userId,
      username: user.username || user.firstName || "Unknown",
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.profile?.bio || "",
      profilePic: user.profile?.profilePic || "",
      backgroundImage: user.profile?.backgroundImage || "",
      followers,
      following,
      isPrivate: user.profile?.isPrivate || false,
      blockedUsers: user.blockedUsers?.map((b) => b.blockedUserId) || [],
      mutedUsers: user.mutedUsers?.map((m) => m.mutedUserId) || [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      dateOfBirth: user.dateOfBirth
        ? user.dateOfBirth.toISOString().split("T")[0]
        : "",
      gender: user.gender || "",
      email: user.email,
    };

    res.status(200).json(formattedProfile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePersonalInformation = async (req, res) => {
  try {
    const { userId } = req.params;
    // แยกเอา username กับ bio ออกจากข้อมูล request body
    const { username, bio, profilePic, backgroundImage, ...restData } =
      req.body;

    const user = await User.findOne({ where: { userId } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ตรวจสอบ username ซ้ำ
    if (username !== user.username) {
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) {
        return res.status(400).json({
          message: "❗️This username is already taken. Please try another one.",
        });
      }
      const isFirstUpdate =
        user.createdAt.getTime() === user.updatedAt.getTime();

      if (!isFirstUpdate) {
        const diffTime = new Date() - new Date(user.updatedAt);
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        if (diffDays < 14) {
          return res.status(400).json({
            message: `❗️You can update your username again in ${Math.ceil(
              14 - diffDays
            )} days.`,
          });
        }
      }
      // ตรวจสอบระยะเวลาการเปลี่ยน username
    }

    // อัปเดตข้อมูลในโมเดล User
    await user.update({ username, ...restData });

    // อัปเดตข้อมูลในโมเดล UserProfile สำหรับ bio
    const userProfile = await UserProfile.findOne({ where: { userId } });
    if (userProfile) {
      // ถ้ามีอยู่แล้วให้ update bio
      await userProfile.update({ bio, profilePic, backgroundImage });
    } else {
      // ถ้ายังไม่มี profile ก็อาจจะสร้างใหม่
      await UserProfile.create({ userId, bio, profilePic, backgroundImage });
    }

    res
      .status(200)
      .json({ message: "Personal Information updated successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    // สมมติว่าใช้ middleware authentication ที่แนบข้อมูลผู้ใช้ไว้ใน req.user
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;

    // ค้นหาผู้ใช้ในฐานข้อมูล
    const user = await User.findOne({ where: { userId } });
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // ตรวจสอบ current password ว่าตรงกับในฐานข้อมูลหรือไม่
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ message: "Current password is incorrect." });
    }

    // เข้ารหัส new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    // อัปเดตรหัสผ่านในฐานข้อมูล
    await User.update({ password: hashedPassword }, { where: { userId } });

    res.status(200).json({ message: "Password changed successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePrivacy = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isPrivate } = req.body; // true หรือ false

    // หา user ในฐานข้อมูล
    const user = await UserProfile.findOne({ where: { userId } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // อัปเดตค่า isPrivate
    user.isPrivate = isPrivate;
    await user.save();

    return res
      .status(200)
      .json({ message: "Privacy setting updated", isPrivate: user.isPrivate });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};

exports.reportProfile = async (req, res) => {
  try {
    const { userId } = req.params; // คนที่ถูกรีพอร์ต
    const reporterId = req.user.userId; // คนรีพอร์ต
    const { reason } = req.body;

    // เช็คว่า user นี้มีจริงไหม
    const user = await User.findOne({ where: { userId } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // เช็คว่ามีการรีพอร์ตไปแล้วหรือยัง (จะให้ report ซ้ำได้ก็ได้ ขึ้นอยู่กับโจทย์)
    const isReported = await ReportedProfiles.findOne({
      where: {
        reportedBy: reporterId,
        reportedUserId: userId,
      },
    });

    if (isReported) {
      return res
        .status(400)
        .json({ message: "You have already reported this user." });
    }

    // สร้างการรีพอร์ตใหม่
    await ReportedProfiles.create({
      reportedBy: reporterId,
      reportedUserId: userId,
      reason,
    });

    return res.status(201).json({ message: "Profile reported successfully." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
