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

exports.getAllPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows: posts } = await Post.findAndCountAll({
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: ReportedPosts,
          as: "reports",
          attributes: ["reportId"],
        },
      ],
    });

    res.status(200).json({
      totalPosts: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      posts,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllComments = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const { count, rows: comments } = await Comment.findAndCountAll({
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: ReportedComments,
          as: "reports",
          attributes: ["reportId"],
        },
      ],
    });

    res.status(200).json({
      totalComments: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      comments,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const [reportedPosts, reportedComments, reportedProfiles] =
      await Promise.all([
        ReportedPosts.findAll(),
        ReportedComments.findAll(),
        ReportedProfiles.findAll(),
      ]);

    const taggedPosts = reportedPosts.map((report) => ({
      type: "post",
      ...report.toJSON(),
    }));

    const taggedComments = reportedComments.map((report) => ({
      type: "comment",
      ...report.toJSON(),
    }));

    const taggedProfiles = reportedProfiles.map((report) => ({
      type: "profile",
      ...report.toJSON(),
    }));

    const allReports = [...taggedPosts, ...taggedComments, ...taggedProfiles];

    allReports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const paginatedReports = allReports.slice(offset, offset + limit);

    res.status(200).json({
      totalReports: allReports.length,
      totalPages: Math.ceil(allReports.length / limit),
      currentPage: page,
      reports: paginatedReports,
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
          attributes: [
            "postId",
            "content",
            "visibility",
            "createdAt",
            "userId",
          ],
          include: [
            { model: ReportedPosts, as: "reports", attributes: ["reportId"] },
          ],
        },
        {
          model: Comment,
          as: "comments",
          attributes: { exclude: ["likeCount"] },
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

exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isActive = false;
    user.deactivatedAt = new Date();
    user.deactiveReason = reason; // เก็บเหตุผลที่ลบไว้ด้วยก็ได้
    await user.save();

    res.status(200).json({ message: "User marked for deletion." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.banUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, duration } = req.body;

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    let days;
    if (duration === "permanent") {
      days = 365 * 100; // 100 ปี
    } else if (duration.includes("day")) {
      days = parseInt(duration);
    } else {
      return res.status(400).json({ message: "Invalid duration" });
    }

    user.isBanned = true;
    user.banReason = reason || "Violation of terms";
    user.bannedAt = new Date();
    user.banDuration = days;

    await user.save();

    res.status(200).json({ message: `User banned for ${duration}`, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
