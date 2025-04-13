const MutedUsers = require("../models/MutedUsers");
const BlockedUsers = require("../models/BlockedUsers");
const UserProfile = require("../models/UserProfile");
const { Op, Sequelize } = require("sequelize");
const { Bestie, Follow, User } = require("../models");

exports.addBestie = async (req, res) => {
  try {
    const userId = req.user.userId;
    const bestieId = req.params.bestieId;

    // เช็คว่าคนนี้เป็น follower เราหรือยัง
    const isFollower = await Follow.findOne({
      where: {
        followerId: bestieId,
        followingId: userId,
        isApproved: true, // กรณี private follow
      },
    });

    if (!isFollower) {
      return res.status(400).json({
        message: "You can only add users who follow you as bestie.",
      });
    }

    await Bestie.create({
      userId,
      bestieId,
    });

    return res.status(201).json({ message: "Bestie added successfully." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.removeBestie = async (req, res) => {
  try {
    const userId = req.user.userId;
    const bestieId = req.params.bestieId;

    await Bestie.destroy({
      where: {
        userId,
        bestieId,
      },
    });

    return res.status(200).json({ message: "Bestie removed successfully." });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.muteUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const { mutedUserId } = req.params;

    const existingMute = await MutedUsers.findOne({
      where: { userId, mutedUserId },
    });
    if (existingMute) {
      return res.status(400).json({ message: "User already muted." });
    }

    const mute = await MutedUsers.create({ userId, mutedUserId });
    res.status(201).json({ message: "User muted successfully", mute });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.unmuteUser = async (req, res) => {
  try {
    const { userId } = req.body; // รับ userId จาก req.body (หรือถ้ามี authentication middleware ให้ใช้ req.user)
    const { mutedUserId } = req.params; // รับ mutedUserId จาก req.params

    const muteRecord = await MutedUsers.findOne({
      where: { userId, mutedUserId },
    });
    if (!muteRecord) {
      return res.status(404).json({ message: "Mute record not found." });
    }

    await muteRecord.destroy();
    res.status(200).json({ message: "User unmuted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.blockUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const { blockedUserId } = req.params;

    // ตรวจสอบว่ามีการ block อยู่แล้วหรือไม่
    const existingBlock = await BlockedUsers.findOne({
      where: { userId, blockedUserId },
    });
    if (existingBlock) {
      return res.status(400).json({ message: "User already blocked." });
    }

    // สร้าง record block
    const block = await BlockedUsers.create({ userId, blockedUserId });

    // Unfollow: ลบความสัมพันธ์การติดตามของผู้ใช้ที่ login กับผู้ใช้ที่ถูกบล็อก
    await Follow.destroy({
      where: {
        [Op.or]: [
          { followerId: userId, followingId: blockedUserId },
          { followerId: blockedUserId, followingId: userId },
        ],
      },
    });

    res
      .status(201)
      .json({ message: "User blocked and unfollowed successfully", block });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.unblockUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const { blockedUserId } = req.params;

    const block = await BlockedUsers.findOne({
      where: { userId, blockedUserId },
    });
    if (!block) {
      return res.status(404).json({ message: "Block not found." });
    }

    await block.destroy();
    res.status(200).json({ message: "User unblocked successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBlockedUsers = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      include: [
        {
          model: BlockedUsers,
          as: "blockedUsers",
          include: [
            {
              model: User,
              as: "blockedUser",
              attributes: ["userId", "username", "firstName", "lastName"], // เอาแค่ field ที่อยู่ใน User table
              include: [
                {
                  model: UserProfile, // Join ไป UserProfile
                  as: "profile", // ตั้ง alias ตาม relation ที่ตั้งไว้
                  attributes: ["profilePic", "bio"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // map ให้เหลือแค่ user ที่ถูก block
    const blockedUsers = user.blockedUsers.map((b) => b.blockedUser);

    res.status(200).json(blockedUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body; // รับ userId และ reason ที่ FE ส่งมา

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    await user.destroy(); // Sequelize จะทำ Cascade ให้เองเพราะเราตั้ง onDelete: "CASCADE" + hooks: true ไว้แล้ว

    res.status(200).json({ message: "Account deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getMutedUsers = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      include: [
        {
          model: MutedUsers,
          as: "mutedUsers", // ตรวจสอบให้ตรงกับ association ที่ตั้งไว้ใน Model
          include: [
            {
              model: User, // ให้ join กับตาราง User
              as: "mutedUser", // alias สำหรับ muted user (ต้องสอดคล้องกับ Model)
              attributes: ["userId", "username", "firstName", "lastName"],
              include: [
                {
                  model: UserProfile,
                  as: "profile",
                  attributes: ["profilePic", "bio"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // map ให้เหลือแค่ user ที่ถูก mute
    const mutedUsers = user.mutedUsers.map((m) => m.mutedUser);

    res.status(200).json(mutedUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBestiesByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByPk(userId, {
      include: [
        {
          model: Bestie,
          as: "bestieList", // ชื่อที่เราสร้าง hasMany
          include: [
            {
              model: User,
              as: "bestieUser", // ดึง user ข้อมูล bestie
              attributes: ["userId", "username", "firstName", "lastName"],
              include: [
                {
                  model: UserProfile,
                  as: "profile",
                  attributes: ["profilePic", "bio"],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // map ให้เหลือแค่ user ที่เรา add bestie ไว้
    const bestieUsers = user.bestieList.map((b) => b.bestieUser);

    res.status(200).json(bestieUsers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
