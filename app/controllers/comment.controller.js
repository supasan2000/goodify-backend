const {
  Comment,
  User,
  CommentMedia,
  CommentLike,
  UserProfile,
  Share,
  Post,
  CommentShare,
  CommentBookmark,
  ReportedComments,
} = require("../models");
const Media = require("../models/Media");
const cloudinary = require("../configs/cloudinary");
const { createNotification } = require("./notification.controller");

exports.createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { userId, content, media } = req.body;

    if (!content)
      return res.status(400).json({ message: "Content is required" });

    // ✅ สร้างคอมเมนต์
    const comment = await Comment.create({ postId, userId, content });
    const commentCount = await Comment.count({ where: { postId } });

    // ✅ ถ้ามี media → อัปโหลดไป Cloudinary
    if (media && media.length > 0) {
      const mediaUrls = [];

      for (const img of media) {
        if (img.mediaUrl && img.mediaUrl.startsWith("data:image")) {
          const folderPath = `users/${userId}/comments/${comment.commentId}`;
          const uploadResponse = await cloudinary.uploader.upload(
            img.mediaUrl,
            {
              folder: folderPath,
              resource_type: "auto",
            }
          );

          mediaUrls.push({
            commentId: comment.commentId,
            mediaUrl: uploadResponse.secure_url,
            folderPath: uploadResponse.public_id,
            mediaType: img.mediaType,
          });
        }
      }

      if (mediaUrls.length > 0) {
        await CommentMedia.bulkCreate(mediaUrls);
      }
    }

    // ✅ สร้าง Notification ถ้า user ไม่ใช่เจ้าของโพสต์
    const post = await Post.findByPk(postId);
    if (post && post.userId !== userId) {
      await createNotification({
        senderId: userId,
        receiverId: post.userId,
        type: "comment",
        postId: post.postId,
        commentId: comment.commentId,
      });
    }

    // ✅ ดึง comment กลับพร้อม user + media
    const fullComment = await Comment.findOne({
      where: { commentId: comment.commentId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName"],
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
      ],
    });

    res.status(201).json({ fullComment, commentCount });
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
          attributes: ["userId", "firstName", "lastName", "username"],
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
        { model: CommentLike, as: "likesList", attributes: ["userId"] },
        {
          model: Comment,
          as: "replies",
          attributes: ["commentId"],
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
      ],
      order: [["createdAt", "ASC"]],
    });

    const formattedComments = comments.map((comment) => ({
      ...comment.toJSON(),
      commentsCount: comment.replies.length, // นับจำนวน replies
      bookmarkCount: comment.commentBookmarks
        ? comment.commentBookmarks.length
        : 0, // นับจำนวน bookmark จาก association
      likeCount: comment.likesList.length, // จำนวนไลค์
      shareCount: comment.commentShares ? comment.commentShares.length : 0,
    }));

    res.status(200).json(formattedComments);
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
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName", "username"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["profilePic"],
            },
          ],
        },
        {
          model: CommentMedia, // ✅ เพิ่มส่วนที่ดึงข้อมูล media ของคอมเมนต์
          as: "media",
          attributes: ["mediaUrl", "mediaType"],
        },
        {
          model: CommentLike, // ✅ ดึงข้อมูล likesList ของคอมเมนต์
          as: "likesList",
          attributes: ["userId"], // เอาเฉพาะ userId ที่กดไลค์
        },
        {
          model: Comment, // ✅ ดึง reply ทั้งหมด
          as: "replies",
          attributes: ["commentId"],
        },
        {
          model: CommentBookmark, // Include association for bookmarks
          as: "commentBookmarks",
          attributes: ["userId"],
        },
        {
          model: CommentShare,
          as: "commentShares",
          attributes: ["userId"],
        },
        {
          model: Post,
          as: "post", // ตรวจสอบให้แน่ใจว่าการเชื่อมโยง (association) ใน Comment กับ Post นั้นใช้ alias นี้
          attributes: ["isCommentingEnabled"],
        },
      ],
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const formattedComment = {
      ...comment.toJSON(),
      commentsCount: comment.replies.length,
      bookmarkCount: comment.commentBookmarks
        ? comment.commentBookmarks.length
        : 0,
      shareCount: comment.commentShares ? comment.commentShares.length : 0,
      isCommentingEnabled: comment.post
        ? comment.post.isCommentingEnabled
        : null,
    };

    res.status(200).json(formattedComment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.getCommentByIdPublic = async (req, res) => {
  try {
    const { postId, commentId } = req.params;

    const comment = await Comment.findOne({
      where: { commentId, postId }, // ตรวจสอบว่า comment นั้นอยู่ในโพสต์ที่ระบุ
      include: [
        {
          model: User,
          as: "user",
          attributes: ["firstName", "lastName", "username"],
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
          model: Comment,
          as: "replies",
          attributes: ["commentId"],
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
      ],
    });

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const formattedComment = {
      ...comment.toJSON(),
      commentsCount: comment.replies.length,
      bookmarkCount: comment.commentBookmarks
        ? comment.commentBookmarks.length
        : 0,
      shareCount: comment.commentShares ? comment.commentShares.length : 0,
    };

    res.status(200).json(formattedComment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.toggleCommentLike = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { userId } = req.body;

    const existingLike = await CommentLike.findOne({
      where: { commentId, userId },
    });

    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (existingLike) {
      await existingLike.destroy();
      comment.likeCount = Math.max((comment.likeCount || 1) - 1, 0);
      await comment.save();
      return res.status(200).json({
        message: "Comment unliked",
        commentId,
        isLiked: false,
        likeCount: comment.likeCount,
      });
    } else {
      await CommentLike.create({ commentId, userId });
      comment.likeCount = (comment.likeCount || 0) + 1;
      await comment.save();

      // ✅ สร้าง Notification (หากไม่กด like คอมเมนต์ของตัวเอง)
      if (comment.userId !== userId) {
        await createNotification({
          senderId: userId,
          receiverId: comment.userId,
          type: "like_comment",
          commentId,
          postId: comment.postId,
        });
      }

      return res.status(201).json({
        message: "Comment liked",
        commentId,
        isLiked: true,
        likeCount: comment.likeCount,
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createReply = async (req, res) => {
  try {
    const { postId, parentCommentId, userId, content, media } = req.body;

    if (!content)
      return res.status(400).json({ message: "Content is required" });

    // ✅ ตรวจสอบว่าคอมเมนต์แม่มีอยู่จริง
    const parentComment = await Comment.findByPk(parentCommentId);
    if (!parentComment) {
      return res.status(404).json({ message: "Parent comment not found" });
    }

    // ✅ สร้าง reply
    const reply = await Comment.create({
      postId,
      userId,
      content,
      parentCommentId,
    });

    if (parentComment && parentComment.userId !== userId) {
      await createNotification({
        senderId: userId,
        receiverId: parentComment.userId,
        type: "reply",
        postId,
        commentId: reply.commentId,
      });
    }

    let uploadedMedia = [];

    // ✅ ถ้ามีรูปภาพ ให้ทำการอัปโหลดไปที่ Cloudinary
    if (media && media.length > 0) {
      const mediaUrls = [];
      for (const img of media) {
        if (img.mediaUrl.startsWith("data:image")) {
          const folderPath = `users/${userId}/comments/${reply.commentId}`;
          const uploadResponse = await cloudinary.uploader.upload(
            img.mediaUrl,
            {
              folder: folderPath,
              resource_type: "auto",
            }
          );

          mediaUrls.push({
            commentId: reply.commentId,
            mediaUrl: uploadResponse.secure_url,
            folderPath: uploadResponse.public_id,
            mediaType: img.mediaType,
          });
        }
      }

      if (mediaUrls.length > 0) {
        uploadedMedia = await CommentMedia.bulkCreate(mediaUrls);
      }
    }

    // ✅ ดึงข้อมูล reply พร้อม user และ media
    const fullReply = await Comment.findOne({
      where: { commentId: reply.commentId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName"],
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
      ],
    });

    res.status(201).json(fullReply);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchReplies = async (req, res) => {
  try {
    const { commentId } = req.params;

    const replies = await Comment.findAll({
      where: { parentCommentId: commentId },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["userId", "firstName", "lastName", "username"],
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
          model: Comment,
          as: "replies",
          attributes: ["commentId"],
        },
        {
          model: CommentBookmark, // Include association for bookmarks
          as: "commentBookmarks",
          attributes: ["userId"],
        },
        {
          model: CommentShare,
          as: "commentShares",
          attributes: ["userId"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    const formattedReplies = replies.map((reply) => ({
      ...reply.toJSON(),
      commentsCount: reply.replies ? reply.replies.length : 0,
      bookmarkCount: reply.commentBookmarks ? reply.commentBookmarks.length : 0,
      shareCount: reply.commentShares ? reply.commentShares.length : 0,
    }));

    res.status(200).json(formattedReplies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createReportedComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { userId, reason, reportedId } = req.body;

    if (!reason) {
      return res.status(400).json({ message: "Reason is required" });
    }

    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const report = await ReportedComments.create({
      commentId,
      reportedBy: userId,
      reportedUserId: reportedId,
      reason,
    });

    res.status(201).json({ message: "Report submitted successfully", report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllReportedComments = async (req, res) => {
  try {
    const reports = await ReportedComments.findAll({
      include: [
        {
          model: Comment,
          as: "reportedComment",
          include: [
            { model: User, as: "user", attributes: ["userId", "username"] },
          ],
        },
        {
          model: User,
          as: "reporter",
          attributes: ["userId", "username"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    // สมมุติว่า req.user.userId มีข้อมูลของผู้ใช้งานปัจจุบันที่ได้ถูกแนบโดย middleware
    const currentUserId = req.user.userId;

    // ค้นหาคอมเมนต์
    const comment = await Comment.findByPk(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    // ตรวจสอบว่า user ที่ร้องขอเป็นเจ้าของคอมเมนต์
    // if (comment.userId !== currentUserId) {
    //   return res
    //     .status(403)
    //     .json({ message: "You are not authorized to delete this comment." });
    // }

    // หากผ่านการตรวจสอบแล้ว ให้ลบคอมเมนต์ออกจากฐานข้อมูล
    await comment.destroy();

    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

exports.updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    const comment = await Comment.findByPk(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    comment.content = content;
    await comment.save();

    res.status(200).json({ message: "Comment updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
