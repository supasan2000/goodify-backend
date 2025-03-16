const { Bookmark, CommentBookmark } = require("../models");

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
