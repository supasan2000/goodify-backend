//const Post = require("../models/Post");
const ReportedPosts = require("../models/ReportedPosts");
const Media = require("../models/Media");
const cloudinary = require("../configs/cloudinary");
//const User = require("../models/User");
const { Op } = require("sequelize");
const { createNotification } = require("./notification.controller");

const {
  Post,
  User,
  PostLike,
  Bookmark,
  Comment,
  Share,
  UserProfile,
  CommentMedia,
  Follow,
} = require("../models");

exports.getAllPosts = async (req, res) => {
  try {
    const { type } = req.query; // ✅ รับ type จาก query params
    const userId = req.user?.userId; // ✅ ดึง userId จาก req.user

    let whereClause = { isHidden: false };

    // ✅ ถ้าเป็น `following` ให้ดึงโพสต์ของคนที่เราติดตามเท่านั้น
    if (type === "following" && userId) {
      const followingIds = await Follow.findAll({
        where: { followerId: userId },
        attributes: ["followingId"],
      });

      const followingList = followingIds.map((follow) => follow.followingId);

      console.log("🔍 Following List:", followingList); // ✅ ตรวจสอบผลลัพธ์

      if (followingList.length > 0) {
        whereClause.userId = followingList; // ✅ ถ้ามีคนที่ follow ให้ดึงโพสต์จากคนเหล่านั้น
      } else {
        whereClause.userId = [0]; // ❗️ ถ้าไม่มีคนที่ follow คืนค่า userId ที่ไม่มีโพสต์
      }
    }

    // ✅ ดึงโพสต์ตามเงื่อนไข whereClause
    const posts = await Post.findAll({
      where: whereClause,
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
        { model: PostLike, as: "likesList", attributes: ["userId"] },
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
      order: [["createdAt", "DESC"]],
    });

    // ✅ ตรวจสอบโพสต์ที่ถูกคืนมา
    console.log("🔎 Posts Count:", posts.length);

    // ✅ เพิ่มการนับจำนวน likes, comments, shares, bookmarks
    const formattedPosts = posts.map((post) => ({
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers.length || 0,
      commentCount: post.comments.length || 0,
      shareCount: post.shares.length || 0,
    }));

    res.status(200).json(formattedPosts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllPostsPublic = async (req, res) => {
  try {
    // รับ type จาก query (default เป็น "explore")
    const type = req.query.type || "explore";

    // สำหรับ public API เราไม่รองรับการดึงโพสต์แบบ "following"
    if (type === "following") {
      return res
        .status(400)
        .json({ message: "Following posts require authentication" });
    }

    // เงื่อนไขสำหรับดึงโพสต์ public: แสดงโพสต์ที่ไม่ถูกซ่อน
    let whereClause = { isHidden: false };

    const posts = await Post.findAll({
      where: whereClause,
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
        { model: PostLike, as: "likesList", attributes: ["userId"] },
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
      order: [["createdAt", "DESC"]],
    });

    console.log("🔎 Public Posts Count:", posts.length);

    // เพิ่มนับจำนวน bookmark, comment, share
    const formattedPosts = posts.map((post) => ({
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers.length || 0,
      commentCount: post.comments.length || 0,
      shareCount: post.shares.length || 0,
    }));

    res.status(200).json(formattedPosts);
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
        {
          model: User,
          as: "user",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["profilePic"],
            },
          ],
        },
        { model: Media, as: "media", attributes: ["mediaUrl", "mediaType"] },
        { model: Bookmark, as: "bookmarkedByUsers", attributes: ["userId"] },
        { model: PostLike, as: "likesList", attributes: ["userId"] },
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
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const formattedPost = {
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers ? post.bookmarkedByUsers.length : 0,
      commentCount: post.comments ? post.comments.length : 0,
      shareCount: post.shares ? post.shares.length : 0,
    };

    res.status(200).json(formattedPost);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.getPostByIdPublic = async (req, res) => {
  try {
    console.log("Post ID:", req.params.postId);
    const { postId } = req.params;

    // หากต้องการให้เฉพาะโพสต์ที่มี visibility เป็น "Public"
    const post = await Post.findOne({
      where: { postId, visibility: "Public" },
      include: [
        {
          model: User,
          as: "user",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["profilePic"],
            },
          ],
        },
        { model: Media, as: "media", attributes: ["mediaUrl", "mediaType"] },
        { model: Bookmark, as: "bookmarkedByUsers", attributes: ["userId"] },
        { model: PostLike, as: "likesList", attributes: ["userId"] },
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
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const formattedPost = {
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers ? post.bookmarkedByUsers.length : 0,
      commentCount: post.comments ? post.comments.length : 0,
      shareCount: post.shares ? post.shares.length : 0,
    };

    res.status(200).json(formattedPost);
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
    const post = await Post.findByPk(id, {
      include: [{ model: Media, as: "media" }],
    });

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.media && post.media.length > 0) {
      for (const media of post.media) {
        if (media.folderPath) {
          try {
            await cloudinary.uploader.destroy(media.folderPath);
          } catch (cloudErr) {
            console.error("Error deleting image from Cloudinary:", cloudErr);
          }
        }
      }
    }

    await Media.destroy({ where: { postId: id } });

    await post.destroy();

    res
      .status(200)
      .json({ message: "Post and associated media deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, visibility, media } = req.body;

    const post = await Post.findByPk(id, {
      include: [{ model: Media, as: "media" }],
    });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.content = content || post.content;
    post.visibility = visibility || post.visibility;
    await post.save();

    const updatedMediaUrls = media
      ? media
          .filter((m) => !m.mediaUrl.startsWith("data:image"))
          .map((m) => m.mediaUrl)
      : [];

    const existingMedia = post.media || [];
    for (const m of existingMedia) {
      if (!updatedMediaUrls.includes(m.mediaUrl)) {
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

    const mediaToAdd = media
      ? media.filter((m) => m.mediaUrl.startsWith("data:image"))
      : [];
    if (mediaToAdd.length > 0) {
      const mediaRecords = [];
      for (const img of mediaToAdd) {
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

    console.log(
      `Before update: Post ${post.postId} isCommentingEnabled = ${post.isCommentingEnabled}`
    );

    post.isCommentingEnabled = !post.isCommentingEnabled;
    await post.save();

    console.log(
      `After update: Post ${post.postId} isCommentingEnabled = ${post.isCommentingEnabled}`
    );

    res.status(200).json({
      message: `Commenting ${
        post.isCommentingEnabled ? "enabled" : "disabled"
      } successfully`,
      post,
    });
  } catch (err) {
    console.error("Error updating commenting status:", err);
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
      // ✅ Unlike
      await existingLike.destroy();
      post.likes = Math.max(0, post.likes - 1);
      await post.save();
      return res.status(200).json({
        message: "Post unliked successfully",
        likes: post.likes,
      });
    } else {
      // ✅ Like
      await PostLike.create({ postId: id, userId });
      post.likes = post.likes + 1;
      await post.save();

      // ✅ เพิ่มสร้าง Notification เฉพาะตอน Like
      if (post.userId !== userId) {
        await createNotification({
          senderId: userId,
          receiverId: post.userId,
          type: "like",
          postId: id,
        });
      }

      return res.status(200).json({
        message: "Post liked successfully",
        likes: post.likes,
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPostsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const posts = await Post.findAll({
      where: { userId },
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
      order: [["createdAt", "DESC"]],
    });

    const formattedPosts = posts.map((post) => ({
      ...post.toJSON(),
      bookmarkCount: post.bookmarkedByUsers.length || 0,
      commentCount: post.comments.length || 0,
      shareCount: post.shares ? post.shares.length : 0,
    }));

    res.status(200).json(formattedPosts);
  } catch (err) {
    console.error("Error fetching user posts:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getSharedPostsByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const shares = await Share.findAll({
      where: { userId, postId: { [Op.ne]: null } },
      include: [
        {
          model: Post,
          as: "sharedPost",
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
              model: Media,
              as: "media",
              attributes: ["mediaUrl", "mediaType"],
            },
            { model: PostLike, as: "likesList", attributes: ["userId"] },
            {
              model: Bookmark,
              as: "bookmarkedByUsers",
              attributes: ["userId"],
            },
            { model: Comment, as: "comments", attributes: ["commentId"] },
            { model: Share, as: "shares", attributes: ["userId"] },
          ],
        },
        {
          model: User,
          as: "originalAuthor",
          attributes: ["userId", "username"],
          include: [
            { model: UserProfile, as: "profile", attributes: ["profilePic"] },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    const formattedShares = shares.map((share) => {
      const post = share.sharedPost.toJSON();

      return {
        ...post,
        isShared: true,
        shareCaption: share.caption,
        originalAuthor: share.originalAuthor,
        sharedAt: share.createdAt,
        shareId: share.shareId,
        commentCount: post.comments ? post.comments.length : 0,
        bookmarkCount: post.bookmarkedByUsers
          ? post.bookmarkedByUsers.length
          : 0,
        shareCount: post.shares ? post.shares.length : 0,
      };
    });

    res.status(200).json(formattedShares);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

exports.getBookmarkedPostsByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const bookmarks = await Bookmark.findAll({
      where: { userId },
      include: [
        {
          model: Post,
          as: "post",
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
              model: Media,
              as: "media",
              attributes: ["mediaUrl", "mediaType"],
            },
            { model: PostLike, as: "likesList", attributes: ["userId"] },
            {
              model: Bookmark,
              as: "bookmarkedByUsers",
              attributes: ["userId"],
            },
            { model: Comment, as: "comments", attributes: ["commentId"] },
            { model: Share, as: "shares", attributes: ["userId"] },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    const formattedBookmarks = bookmarks.map((bookmark) => {
      const post = bookmark.post.toJSON();

      return {
        ...post,
        isBookmarked: true,
        bookmarkedAt: bookmark.createdAt,
        bookmarkId: bookmark.bookmarkId,
        commentCount: post.comments ? post.comments.length : 0,
        bookmarkCount: post.bookmarkedByUsers
          ? post.bookmarkedByUsers.length
          : 0,
        shareCount: post.shares ? post.shares.length : 0,
      };
    });

    res.status(200).json(formattedBookmarks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
