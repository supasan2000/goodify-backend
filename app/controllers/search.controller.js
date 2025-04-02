const {
  User,
  Post,
  UserProfile,
  Media,
  Bookmark,
  PostLike,
  Comment,
  Share,
  Follow,
} = require("../models");
const { Op } = require("sequelize");

exports.search = async (req, res) => {
  try {
    const { query } = req.query;
    const me = req.user?.userId; // ดึง userId ของคนที่ล็อกอิน

    if (!query) {
      // ถ้าไม่มี query ส่งกลับข้อมูลว่าง
      return res.json({ users: [], posts: [] });
    }

    // 1) ค้นหาผู้ใช้
    const users = await User.findAll({
      where: {
        [Op.or]: [
          { username: { [Op.like]: `%${query}%` } },
          { firstName: { [Op.like]: `%${query}%` } },
          { lastName: { [Op.like]: `%${query}%` } },
        ],
      },
      include: [
        {
          model: UserProfile,
          as: "profile",
          attributes: ["bio", "profilePic"],
        },
      ],
      attributes: ["userId", "username", "firstName", "lastName"],
    });

    // 2) Post-processing: เพิ่มสถานะ follow สำหรับผู้ใช้แต่ละคน
    // ใช้ Promise.all เพื่อให้รอการเช็ค Follow เสร็จครบทุกคนก่อน
    await Promise.all(
      users.map(async (u) => {
        // ถ้าเป็นบัญชีของตัวเอง
        if (u.userId === me) {
          u.dataValues.isMe = true;
          u.dataValues.isFollowing = false;
          u.dataValues.isRequested = false;
          return;
        }

        // เช็คในตาราง Follows
        const followRecord = await Follow.findOne({
          where: {
            followerId: me,
            followingId: u.userId,
          },
        });

        if (followRecord) {
          // ถ้าเจอเรคคอร์ดในตาราง Follow
          if (followRecord.isApproved) {
            u.dataValues.isFollowing = true;
            u.dataValues.isRequested = false;
          } else {
            // เคยกด follow แต่ยังไม่อนุมัติ
            u.dataValues.isFollowing = false;
            u.dataValues.isRequested = true;
          }
        } else {
          // ยังไม่เคยกด follow
          u.dataValues.isFollowing = false;
          u.dataValues.isRequested = false;
        }
      })
    );

    // 3) ค้นหาโพสต์
    const posts = await Post.findAll({
      where: {
        content: { [Op.like]: `%${query}%` },
      },
      include: [
        {
          model: Media,
          as: "media",
          attributes: ["mediaUrl", "mediaType"],
        },
        {
          model: User,
          as: "user",
          attributes: ["userId", "username", "firstName", "lastName"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["profilePic"],
            },
          ],
        },
        {
          model: Bookmark,
          as: "bookmarkedByUsers",
          attributes: ["userId"],
        },
        {
          model: PostLike,
          as: "likesList",
          attributes: ["userId"],
        },
        {
          model: Comment,
          as: "comments",
          attributes: ["commentId"],
        },
        {
          model: Share,
          as: "shares",
          attributes: ["userId"],
        },
      ],
      attributes: ["postId", "content", "createdAt", "isCommentingEnabled"],
      order: [["createdAt", "DESC"]],
    });

    const formattedPosts = posts.map((post) => ({
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers.length || 0,
      commentCount: post.comments.length || 0,
      shareCount: post.shares.length || 0,
      likeCount: post.likesList.length || 0,
    }));

    // ส่ง users (พร้อม field isMe, isFollowing, isRequested) และ posts กลับไป
    return res.json({ users, posts: formattedPosts });
  } catch (error) {
    console.error("Error in search controller:", error);
    return res.status(500).json({ error: error.message });
  }
};
