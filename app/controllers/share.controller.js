const {
  Share,
  User,
  Post,
  Comment,
  CommentShare,
  CommentMedia,
  UserProfile,
  CommentLike,
  CommentBookmark,
} = require("../models");
const { createNotification } = require("./notification.controller");

// ✅ Toggle แชร์ (Post)
exports.toggleShare = async (req, res) => {
  try {
    const { userId, postId } = req.body;

    // ✅ ดึง originalUserId ของโพสต์ต้นฉบับก่อน
    const originalPost = await Post.findOne({ where: { postId } });
    if (!originalPost) {
      return res.status(404).json({ error: "Post not found" });
    }

    let existingShare = await Share.findOne({ where: { userId, postId } });

    if (existingShare) {
      await existingShare.destroy();
      const shareCount = await Share.count({ where: { postId } });
      return res.status(200).json({
        message: "Unshared",
        isShared: false,
        postId,
        shareCount,
      });
    } else {
      await Share.create({
        userId,
        postId,
        originalUserId: originalPost.userId, // ✅ เพิ่มค่า originalUserId ให้ไม่เป็น null
      });

      if (originalPost.userId !== userId) {
        await createNotification({
          senderId: userId,
          receiverId: originalPost.userId,
          type: "share",
          postId,
        });
      }

      const shareCount = await Share.count({ where: { postId } });
      return res.status(201).json({
        message: "Shared",
        isShared: true,
        postId,
        shareCount,
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ✅ ดึงสถานะการแชร์และจำนวนแชร์
exports.getShareStatus = async (req, res) => {
  try {
    const { userId, postId } = req.query;

    const totalShares = await Share.count({ where: { postId } });
    const isShared = await Share.findOne({ where: { userId, postId } });

    res.status(200).json({ totalShares, isShared: !!isShared });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleCommentShare = async (req, res) => {
  try {
    const { userId, commentId } = req.body;

    const originalComment = await Comment.findOne({ where: { commentId } });
    if (!originalComment) {
      return res.status(404).json({ error: "Comment not found" });
    }

    let existingShare = await CommentShare.findOne({
      where: { userId, commentId },
    });

    if (existingShare) {
      await existingShare.destroy();
    } else {
      await CommentShare.create({
        userId,
        commentId,
        originalUserId: originalComment.userId,
      });

      // ✅ สร้าง Notification สำหรับ share_comment
      if (originalComment.userId !== userId) {
        await createNotification({
          senderId: userId,
          receiverId: originalComment.userId,
          type: "share_comment",
          postId: originalComment.postId,
          commentId,
        });
      }
    }

    // ✅ นับจำนวนแชร์ใหม่
    const shareCount = await CommentShare.count({ where: { commentId } });

    // ✅ ดึงรายการแชร์ใหม่ (เพื่ออัปเดต Redux)
    const updatedShares = await CommentShare.findAll({
      where: { commentId },
      attributes: ["userId"],
    });

    return res.status(200).json({
      message: existingShare ? "Unshared" : "Shared",
      isShared: !existingShare,
      commentId,
      shareCount,
      commentShares: updatedShares, // ✅ ส่งค่า `commentShares` กลับไปให้ Redux
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSharedCommentsByUser = async (req, res) => {
  const { userId } = req.params;

  try {
    const sharedComments = await CommentShare.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: Comment,
          as: "sharedComment",
          attributes: [
            "commentId",
            "postId",
            "content",
            "userId",
            "parentCommentId",
            "createdAt",
            "updatedAt",
          ],
          include: [
            {
              model: User,
              as: "user",
              attributes: ["userId", "username", "firstName"],
              include: [
                {
                  model: UserProfile,
                  as: "profile",
                  attributes: ["profilePic"],
                },
              ],
            },
            {
              model: CommentLike,
              as: "likesList",
              attributes: ["userId"],
            },
            {
              model: CommentBookmark,
              as: "commentBookmarks",
              attributes: ["userId"],
            },
            {
              model: CommentShare,
              as: "commentShares",
              attributes: ["userId"],
            },
            {
              model: Comment,
              as: "replies",
              attributes: ["commentId"],
            },
            {
              model: Post,
              as: "post",
              attributes: ["isCommentingEnabled"],
            },
          ],
        },
      ],
    });

    res.status(200).json(sharedComments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
