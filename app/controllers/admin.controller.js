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

    const totalPosts = posts.length;

    res.status(200).json({
      totalPosts,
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

    totalComments = comments.length;
    res.status(200).json({
      totalComments: totalComments,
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

    const groupedPosts = reportedPosts.reduce((acc, report) => {
      const postId = report.postId;
      if (!acc[postId]) {
        acc[postId] = { type: "Post", postId, count: 0, reports: [] };
      }
      acc[postId].count += 1;
      acc[postId].reports.push(report.toJSON());
      return acc;
    }, {});

    const groupedComments = reportedComments.reduce((acc, report) => {
      const commentId = report.commentId;
      if (!acc[commentId]) {
        acc[commentId] = { type: "Comment", commentId, count: 0, reports: [] };
      }
      acc[commentId].count += 1;
      acc[commentId].reports.push(report.toJSON());
      return acc;
    }, {});

    const groupedProfiles = reportedProfiles.reduce((acc, report) => {
      const profileId = report.profileId;
      if (!acc[profileId]) {
        acc[profileId] = { type: "Profile", profileId, count: 0, reports: [] };
      }
      acc[profileId].count += 1;
      acc[profileId].reports.push(report.toJSON());
      return acc;
    }, {});

    const allReports = [
      ...Object.values(groupedPosts),
      ...Object.values(groupedComments),
      ...Object.values(groupedProfiles),
    ];

    allReports.sort(
      (a, b) =>
        new Date(b.reports[0].createdAt) - new Date(a.reports[0].createdAt)
    );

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
            {
              model: ReportedPosts,
              as: "reports",
              attributes: ["reportId", "reason", "createdAt", "reportedBy"],
            },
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
              attributes: ["reportId", "reason", "createdAt", "reportedBy"],
            },
          ],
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

    const reportedProfiles = await ReportedProfiles.findAll({
      where: { reportedUserId: userId },
    });

    const reportedPosts = await ReportedPosts.findAll({
      where: { reportedUserId: userId },
    });

    const reportedComments = await ReportedComments.findAll({
      where: { reportedUserId: userId },
    });

    const reports = [
      ...reportedProfiles.map((r) => ({
        ...r.toJSON(),
        type: "Profile",
      })),
      ...reportedPosts.map((r) => ({
        ...r.toJSON(),
        type: "Post",
      })),
      ...reportedComments.map((r) => ({
        ...r.toJSON(),
        type: "Comment",
      })),
    ];

    res.status(200).json({
      userId: user.userId,
      username: user.username,
      email: user.email,
      isBanned: user.isBanned,
      banReason: user.banReason,
      bannedDuration: user.banDuration,
      profile: user.profile,
      posts: user.posts,
      comments: user.comments,
      following: user.followingList?.map((f) => f.followingId) || [],
      followers: user.followersList?.map((f) => f.followerId) || [],
      reports,
    });
  } catch (err) {
    console.error(err);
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
