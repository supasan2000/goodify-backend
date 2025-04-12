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
  BlockedUsers,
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

    let blockedIds = [];
    if (me) {
      // ดึงรายชื่อผู้ใช้ที่บล็อกเรา (BlockedUsers ที่มี blockedUserId เท่ากับ me)
      const blockedByRecords = await require("../models").BlockedUsers.findAll({
        where: { blockedUserId: me },
        attributes: ["userId"],
      });
      const blockedByList = blockedByRecords.map((record) => record.userId);

      // ดึงรายชื่อผู้ใช้ที่เราได้บล็อก (BlockedUsers ที่มี userId เท่ากับ me)
      const blockedRecords = await require("../models").BlockedUsers.findAll({
        where: { userId: me },
        attributes: ["blockedUserId"],
      });
      const blockedList = blockedRecords.map((record) => record.blockedUserId);

      // รวมรายชื่อผู้ใช้ที่เกี่ยวข้องกับ block
      blockedIds = [...blockedByList, ...blockedList];
    }

    // --- ค้นหาผู้ใช้ ---
    // เพิ่มเงื่อนไขว่า userId ของผู้ใช้ที่ค้นหาต้องไม่อยู่ใน blockedIds
    const users = await User.findAll({
      where: {
        [Op.and]: [
          {
            [Op.or]: [
              { username: { [Op.like]: `%${query}%` } },
              { firstName: { [Op.like]: `%${query}%` } },
              { lastName: { [Op.like]: `%${query}%` } },
            ],
          },
          ...(blockedIds.length
            ? [{ userId: { [Op.notIn]: blockedIds } }]
            : []),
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

    // 2) เพิ่มสถานะ follow สำหรับผู้ใช้แต่ละคน
    await Promise.all(
      users.map(async (u) => {
        if (u.userId === me) {
          u.dataValues.isMe = true;
          u.dataValues.isFollowing = false;
          u.dataValues.isRequested = false;
          return;
        }
        const followRecord = await Follow.findOne({
          where: {
            followerId: me,
            followingId: u.userId,
          },
        });
        if (followRecord) {
          if (followRecord.isApproved) {
            u.dataValues.isFollowing = true;
            u.dataValues.isRequested = false;
          } else {
            u.dataValues.isFollowing = false;
            u.dataValues.isRequested = true;
          }
        } else {
          u.dataValues.isFollowing = false;
          u.dataValues.isRequested = false;
        }
      })
    );

    // --- ค้นหาโพสต์ ---
    // เพิ่มเงื่อนไขใน where clause ให้ content ตรงกับ query และ userId ของโพสต์ต้องไม่อยู่ใน blockedIds
    const posts = await Post.findAll({
      where: {
        [Op.and]: [
          { content: { [Op.like]: `%${query}%` } },
          { isHidden: { [Op.ne]: 1 } },
          ...(blockedIds.length
            ? [{ userId: { [Op.notIn]: blockedIds } }]
            : []),
        ],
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

    return res.json({ users, posts: formattedPosts });
  } catch (error) {
    console.error("Error in search controller:", error);
    return res.status(500).json({ error: error.message });
  }
};
