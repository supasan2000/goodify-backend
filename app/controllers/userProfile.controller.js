const {
  User,
  UserProfile,
  BlockedUsers,
  MutedUsers,
  Follow,
} = require("../models");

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
        },
        {
          model: Follow,
          as: "followingList",
          attributes: ["followingId"],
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
    };

    res.status(200).json(formattedProfile);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const { bio, profilePic, backgroundImage, isPrivate } = req.body;

    let profile = await UserProfile.findOne({ where: { userId } });

    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    await profile.update({ bio, profilePic, backgroundImage, isPrivate });

    res.status(200).json({ message: "Profile updated successfully", profile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
