const { Bookmark } = require("../models");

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
