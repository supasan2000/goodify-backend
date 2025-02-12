//const Post = require("../models/Post");
const ReportedPosts = require("../models/ReportedPosts");
const Media = require("../models/Media");
const cloudinary = require("../configs/cloudinary");
//const User = require("../models/User");
const { Post, User, PostLike } = require("../models");

exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.findAll({
      include: [
        {
          model: Media,
          as: "media",
          attributes: ["mediaUrl", "mediaType"],
        },
        {
          model: User,
          as: "user", // ชื่อต้องตรงกับ `as` ที่กำหนดในความสัมพันธ์
          attributes: ["userId", "username", "firstName", "lastName"], // เลือกเฉพาะฟิลด์ที่ต้องการ
        },
      ],
      where: { isHidden: false },
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPostById = async (req, res) => {
  try {
    console.log("Post ID:", req.params.postId);
    const { postId } = req.params;

    const post = await Post.findOne({
      where: { postId },
      include: [
        { model: User, as: "user", attributes: ["firstName", "lastName"] },
        { model: Media, as: "media", attributes: ["mediaUrl", "mediaType"] },
      ],
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.status(200).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.createPost = async (req, res) => {
  try {
    const { userId, content, visibility, media } = req.body;

    const post = await Post.create({ userId, content, visibility });

    console.log("Media", media);

    if (media && media.length > 0) {
      const mediaUrls = [];

      for (const img of media) {
        if (img.mediaUrl.startsWith("data:image")) {
          const folderPath = `users/${userId}/posts/${post.postId}`;
          const uploadResponse = await cloudinary.uploader.upload(
            img.mediaUrl,
            {
              folder: folderPath,
              resource_type: "auto",
            }
          );

          console.log("Cloudinary Upload Response:", uploadResponse);

          mediaUrls.push({
            postId: post.postId,
            mediaUrl: uploadResponse.secure_url,
            folderPath: uploadResponse.public_id,
            mediaType: img.mediaType,
          });
        }
      }

      if (mediaUrls.length > 0) {
        console.log("Media to be saved in DB:", mediaUrls);
        await Media.bulkCreate(mediaUrls);
        console.log("Media saved successfully in DB");
      } else {
        console.log("No media uploaded");
      }
    }

    res.status(201).json({
      message: "Post created successfully",
      post,
    });
  } catch (err) {
    console.error("Error saving media:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await Post.findByPk(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    await post.destroy();
    res.status(200).json({ message: "Post deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params; // Post ID ที่จะแก้ไข
    const { content, visibility, media } = req.body; // media เป็น array ของ object { mediaUrl, mediaType }

    // ดึงโพสต์พร้อมข้อมูล media ที่เกี่ยวข้อง
    const post = await Post.findByPk(id, {
      include: [{ model: Media, as: "media" }],
    });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // อัปเดตข้อมูลพื้นฐานของโพสต์
    post.content = content || post.content;
    post.visibility = visibility || post.visibility;
    await post.save();

    // === การอัปเดต media ===

    // 1. รายการ media จาก request ที่เป็น "existing" (ไม่ใช่ Base64)
    const updatedMediaUrls = media
      ? media
          .filter((m) => !m.mediaUrl.startsWith("data:image"))
          .map((m) => m.mediaUrl)
      : [];

    // 2. ลบ media ที่มีอยู่ในฐานข้อมูลแต่ไม่มีในรายการ updatedMediaUrls
    const existingMedia = post.media || [];
    for (const m of existingMedia) {
      if (!updatedMediaUrls.includes(m.mediaUrl)) {
        // ลบภาพจาก Cloudinary หากมีข้อมูล folderPath
        if (m.folderPath) {
          try {
            await cloudinary.uploader.destroy(m.folderPath);
          } catch (cloudErr) {
            console.error("Error deleting image from Cloudinary:", cloudErr);
          }
        }
        await m.destroy();
      }
    }

    // 3. สำหรับ media ใหม่ที่มาจาก request (Base64 string)
    const mediaToAdd = media
      ? media.filter((m) => m.mediaUrl.startsWith("data:image"))
      : [];
    if (mediaToAdd.length > 0) {
      const mediaRecords = [];
      for (const img of mediaToAdd) {
        // กำหนด folderPath สำหรับการอัปโหลดภาพ
        const folderPath = `users/${post.userId}/posts/${post.postId}`;
        const uploadResponse = await cloudinary.uploader.upload(img.mediaUrl, {
          folder: folderPath,
          resource_type: "auto",
        });
        mediaRecords.push({
          postId: post.postId,
          mediaUrl: uploadResponse.secure_url,
          folderPath: uploadResponse.public_id,
          mediaType: img.mediaType,
        });
      }
      if (mediaRecords.length > 0) {
        await Media.bulkCreate(mediaRecords);
      }
    }
    // === สิ้นสุดการอัปเดต media ===

    // รีเฟรชข้อมูลโพสต์พร้อม media ใหม่
    const updatedPost = await Post.findByPk(id, {
      include: [{ model: Media, as: "media" }],
    });
    res.status(200).json(updatedPost);
  } catch (err) {
    console.error("Error updating post:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.hidePost = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await Post.findByPk(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.isHidden = true;
    await post.save();

    res.status(200).json({ message: "Post hidden successfully", post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleCommenting = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await Post.findByPk(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.isCommentingEnabled = req.body.isCommentingEnabled;
    await post.save();

    res.status(200).json({ message: "Commenting status updated", post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.reportPost = async (req, res) => {
  try {
    const { reason } = req.body;
    const { postId } = req.params;
    const { userId } = req.body;

    const existingReport = await ReportedPosts.findOne({
      where: { postId, reportedBy: userId },
    });
    if (existingReport) {
      return res
        .status(400)
        .json({ message: "You have already reported this post." });
    }

    const report = await ReportedPosts.create({
      postId,
      reportedBy: userId,
      reason,
    });
    res.status(201).json({ message: "Post reported successfully", report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.likePost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const post = await Post.findByPk(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const existingLike = await PostLike.findOne({
      where: { postId: id, userId },
    });

    if (existingLike) {
      await existingLike.destroy();
      post.likes = Math.max(0, post.likes - 1);
      await post.save();
      return res.status(200).json({
        message: "Post unliked successfully",
        likes: post.likes,
      });
    } else {
      await PostLike.create({ postId: id, userId });
      post.likes = post.likes + 1;
      await post.save();
      return res.status(200).json({
        message: "Post liked successfully",
        likes: post.likes,
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
