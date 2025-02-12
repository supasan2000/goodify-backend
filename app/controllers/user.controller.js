const MutedUsers = require("../models/MutedUsers");
const BlockedUsers = require("../models/BlockedUsers");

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

exports.blockUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const { blockedUserId } = req.params;

    const existingBlock = await BlockedUsers.findOne({
      where: { userId, blockedUserId },
    });
    if (existingBlock) {
      return res.status(400).json({ message: "User already blocked." });
    }

    const block = await BlockedUsers.create({ userId, blockedUserId });
    res.status(201).json({ message: "User blocked successfully", block });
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
