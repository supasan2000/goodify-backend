const {
  Bookmark,
  Post,
  Media,
  User,
  UserProfile,
  PostLike,
  Comment,
  Share,
  CommentBookmark,
  CommentShare,
  CommentMedia,
  CommentLike,
} = require("../models");

exports.toggleBookmark = async (req, res) => {
  try {
    const { userId, postId } = req.body;

    const existingBookmark = await Bookmark.findOne({
      where: { userId, postId },
    });

    if (existingBookmark) {
      await existingBookmark.destroy();
      // นับจำนวน bookmark หลังจากลบ
      const bookmarkCount = await Bookmark.count({ where: { postId } });
      return res.status(200).json({
        message: "Bookmark removed",
        postId,
        isBookmarked: false,
        bookmarkCount,
      });
    }

    await Bookmark.create({ userId, postId });
    // นับจำนวน bookmark หลังจากเพิ่ม
    const bookmarkCount = await Bookmark.count({ where: { postId } });
    return res.status(201).json({
      message: "Bookmark added",
      postId,
      isBookmarked: true,
      bookmarkCount,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.toggleCommentBookmark = async (req, res) => {
  const { userId, commentId } = req.body;
  try {
    // ตรวจสอบว่า bookmark สำหรับคอมเมนต์นี้ของผู้ใช้นี้มีอยู่หรือไม่
    const existingBookmark = await CommentBookmark.findOne({
      where: { userId, commentId },
    });

    if (existingBookmark) {
      // ถ้ามีอยู่แล้ว ให้ลบ (unbookmark)
      await existingBookmark.destroy();
      // นับจำนวน bookmark ที่เหลือของคอมเมนต์นั้น
      const bookmarkCount = await CommentBookmark.count({
        where: { commentId },
      });
      return res.json({ isBookmarked: false, bookmarkCount });
    } else {
      // ถ้าไม่มี ให้สร้างใหม่ (bookmark)
      await CommentBookmark.create({ userId, commentId });
      const bookmarkCount = await CommentBookmark.count({
        where: { commentId },
      });
      return res.json({ isBookmarked: true, bookmarkCount });
    }
  } catch (error) {
    console.error("Error toggling comment bookmark:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.getBookmarksByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const commentBookmarks = await CommentBookmark.findAll({
      where: { userId },
      include: [
        {
          model: Comment,
          as: "bookmarkedComment",
          include: [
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
              model: CommentMedia,
              as: "media",
              attributes: ["mediaUrl", "mediaType"],
            },
            {
              model: CommentLike,
              as: "likesList",
              attributes: ["userId"],
            },
            {
              model: CommentShare,
              as: "commentShares",
              attributes: ["userId"],
            },
            {
              model: CommentBookmark,
              as: "commentBookmarks",
              attributes: ["userId"],
            },
            {
              model: Post,
              as: "post",
              attributes: ["postId", "isCommentingEnabled"], // ดึง postId ต้นทางด้วย
            },
          ],
        },
      ],
    });

    const formatted = commentBookmarks.map((bookmark) => {
      const comment = bookmark.bookmarkedComment;
      return {
        ...comment.toJSON(),
        commentsCount: comment.replies?.length || 0,
        bookmarkCount: comment.commentBookmarks?.length || 0,
        likeCount: comment.likesList?.length || 0,
        shareCount: comment.commentShares?.length || 0,
        isCommentingEnabled: comment.post?.isCommentingEnabled || true,
      };
    });

    res.status(200).json(formatted);
  } catch (error) {
    console.error("Error fetching comment bookmarks:", error);
    res.status(500).json({ error: error.message });
  }
};
