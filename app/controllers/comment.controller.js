const { Comment, User, CommentMedia } = require("../models");
const Media = require("../models/Media");
const cloudinary = require("../configs/cloudinary");

exports.createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    // เพิ่ม media เข้าไปใน req.body ด้วย
    const { userId, content, media } = req.body;
    if (!content)
      return res.status(400).json({ message: "Content is required" });

    // สร้าง comment ใหม่
    const comment = await Comment.create({ postId, userId, content });

    // ถ้ามี media ส่งเข้ามา
    if (media && media.length > 0) {
      const mediaUrls = [];

      // สำหรับแต่ละรูป ให้ upload ไปที่ Cloudinary
      for (const img of media) {
        if (img.mediaUrl && img.mediaUrl.startsWith("data:image")) {
          // กำหนด folder สำหรับ comment media
          const folderPath = `users/${userId}/comments/${comment.commentId}`;
          const uploadResponse = await cloudinary.uploader.upload(
            img.mediaUrl,
            {
              folder: folderPath,
              resource_type: "auto",
            }
          );
          console.log(
            "Cloudinary Upload Response for Comment:",
            uploadResponse
          );
          mediaUrls.push({
            commentId: comment.commentId,
            mediaUrl: uploadResponse.secure_url,
            folderPath: uploadResponse.public_id,
            mediaType: img.mediaType, // คาดว่า client ส่งค่า mediaType มาด้วย
          });
        }
      }

      if (mediaUrls.length > 0) {
        console.log("Comment Media to be saved:", mediaUrls);
        await CommentMedia.bulkCreate(mediaUrls);
        console.log("Comment media saved successfully");
      } else {
        console.log("No comment media uploaded");
      }
    }

    // ดึงข้อมูล comment พร้อม include user และ comment media
    const fullComment = await Comment.findOne({
      where: { commentId: comment.commentId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName", "profilePic"],
        },
        {
          model: CommentMedia,
          as: "media",
          attributes: ["mediaUrl", "mediaType"],
        },
      ],
    });

    res.status(201).json(fullComment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ดึงคอมเมนต์ทั้งหมดสำหรับโพสต์
exports.getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const comments = await Comment.findAll({
      where: { postId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName", "profilePic"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });
    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCommentById = async (req, res) => {
  try {
    const { postId, commentId } = req.params;

    const comment = await Comment.findOne({
      where: { commentId, postId }, // Ensure comment belongs to the post
      include: [
        { model: User, as: "user", attributes: ["firstName", "lastName"] },
      ],
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const formattedComment = {
      ...comment.toJSON(),
      bookmarkCount: comment.bookmarkedByUsers
        ? comment.bookmarkedByUsers.length
        : 0,
    };

    res.status(200).json(formattedComment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
