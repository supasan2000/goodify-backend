// controllers/admin.controller.js
const {
  User,
  Post,
  Comment,
  ReportedPosts,
  ReportedProfiles,
  UserProfile,
  ReportedComments,
  Follow,
} = require("../models");

exports.getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows: users } = await User.findAndCountAll({
      attributes: { exclude: ["password"] },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      totalUsers: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      users,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findOne({
      where: { userId },
      include: [
        { model: UserProfile, as: "profile" },
        {
          model: Post,
          as: "posts",
          attributes: ["postId"],
          include: [
            { model: ReportedPosts, as: "reports", attributes: ["reportId"] },
          ],
        },
        {
          model: Comment,
          as: "comments",
          attributes: ["commentId"],
          include: [
            {
              model: ReportedComments,
              as: "reports",
              attributes: ["reportId"],
            },
          ],
        },
        {
          model: ReportedProfiles,
          as: "profileReports",
          attributes: ["reportId"],
        },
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
      ],
    });

    const postReportCount = user.posts?.reduce(
      (acc, p) => acc + (p.reports?.length || 0),
      0
    );
    const commentReportCount = user.comments?.reduce(
      (acc, c) => acc + (c.reports?.length || 0),
      0
    );
    const profileReportCount = user.profileReports?.length || 0;

    res.status(200).json({
      userId: user.userId,
      username: user.username,
      email: user.email,
      isBanned: user.isBanned,
      banReason: user.banReason,
      profile: user.profile,
      posts: user.posts,
      comments: user.comments,
      reportedPostCount: postReportCount,
      reportedCommentCount: commentReportCount,
      reportedProfileCount: profileReportCount,
      following: user.followingList?.map((f) => f.followingId) || [],
      followers: user.followersList?.map((f) => f.followerId) || [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
