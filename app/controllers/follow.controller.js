const { UserProfile, Notification, Bestie } = require("../models");
const Follow = require("../models/Follow");
const User = require("../models/User");
const { createNotification } = require("./notification.controller");

exports.followUser = async (req, res) => {
  try {
    const followerId = req.user.userId;
    const { followingId } = req.body;

    if (followerId === followingId) {
      return res.status(400).json({ message: "You cannot follow yourself." });
    }

    const existing = await Follow.findOne({
      where: { followerId, followingId },
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: "Already followed or requested." });
    }

    const targetUserProfile = await UserProfile.findOne({
      where: { userId: followingId },
    });
    if (!targetUserProfile) {
      return res.status(404).json({ message: "User not found." });
    }

    const isPrivate = targetUserProfile.isPrivate;

    const follow = await Follow.create({
      followerId,
      followingId,
      isApproved: !isPrivate, // อนุมัติอัตโนมัติถ้าไม่ private
    });

    await createNotification({
      senderId: followerId,
      receiverId: followingId,
      type: isPrivate ? "request" : "follow",
    });

    res.status(201).json({
      message: isPrivate ? "Follow request sent." : "Followed successfully.",
      follow,
      isApproved: !isPrivate,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.unfollowUser = async (req, res) => {
  try {
    const followerId = req.user.userId;
    const { followingId } = req.params;

    await Follow.destroy({ where: { followerId, followingId } });

    await Bestie.destroy({
      where: { userId: followerId, bestieId: followingId },
    });

    res.status(200).json({ message: "Unfollowed successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.approveFollow = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { followerId } = req.body;

    const follow = await Follow.findOne({
      where: { followerId, followingId: userId, isApproved: false },
    });

    if (!follow) {
      return res.status(404).json({ message: "Follow request not found." });
    }

    follow.isApproved = true;
    await follow.save();

    await Notification.update(
      { type: "follow" },
      {
        where: {
          senderId: followerId,
          receiverId: userId,
          type: "request",
        },
      }
    );

    res.status(200).json({ message: "Follow request approved.", follow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.rejectFollow = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { followerId } = req.body;

    const deleted = await Follow.destroy({
      where: { followerId, followingId: userId, isApproved: false },
    });

    await Notification.destroy({
      where: {
        senderId: followerId,
        receiverId: userId,
        type: "request",
      },
    });

    res.status(200).json({ message: "Follow request rejected." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
