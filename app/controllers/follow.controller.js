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

exports.getFollowersByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const followers = await Follow.findAll({
      where: {
        followingId: userId,
        isApproved: true,
      },
      include: [
        {
          model: User,
          as: "follower",
          attributes: ["userId", "username", "firstName"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["bio", "profilePic"],
            },
            {
              model: Follow,
              as: "followingList",
              attributes: ["followingId", "isApproved"],
              where: { isApproved: true },
              required: false,
            },
          ],
        },
      ],
    });

    const formatted = followers.map((f) => ({
      userId: f.follower.userId,
      username: f.follower.username,
      firstName: f.follower.firstName,
      bio: f.follower.profile?.bio || "",
      profilePic: f.follower.profile?.profilePic || "",
      usersFollowing: f.follower.followingList.map((fl) => ({
        userId: fl.followingId,
      })),
    }));

    res.status(200).json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getFollowingByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const following = await Follow.findAll({
      where: {
        followerId: userId,
        isApproved: true,
      },
      include: [
        {
          model: User,
          as: "following",
          attributes: ["userId", "username", "firstName"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["bio", "profilePic"],
            },
            {
              model: Follow,
              as: "followingList",
              attributes: ["followingId", "isApproved"],
              required: false,
              where: { isApproved: true },
            },
          ],
        },
      ],
    });

    const formatted = following.map((f) => ({
      userId: f.following.userId,
      username: f.following.username,
      firstName: f.following.firstName,
      bio: f.following.profile?.bio || "",
      profilePic: f.following.profile?.profilePic || "",
      usersFollowing: f.following.followingList.map((fl) => ({
        userId: fl.followingId,
        isApproved: fl.isApproved,
      })),
    }));

    res.status(200).json(formatted);
  } catch (err) {
    console.error("Error in getFollowingByUserId:", err);
    res.status(500).json({ error: err.message });
  }
};
