// controllers/notification.controller.js
const Notification = require("../models/Notification");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const UserProfile = require("../models/UserProfile");
const sendPushNotification = require("../utils/sendPushNotification");

// 📌 ดึง notification ทั้งหมดของผู้ใช้ (พร้อม filter)
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query;

    const whereClause = { receiverId: userId };
    if (status === "unread") whereClause.isRead = false;
    if (status === "read") whereClause.isRead = true;

    const notifications = await Notification.findAll({
      where: whereClause,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: User,
          as: "sender",
          attributes: ["userId", "firstName", "lastName", "username"],
          include: [
            {
              model: UserProfile,
              as: "profile",
              attributes: ["profilePic"],
            },
          ],
        },
        { model: Post, as: "post", attributes: ["postId", "content"] },
        { model: Comment, as: "comment", attributes: ["commentId", "content"] },
      ],
    });

    // ✅ กรอง noti type "follow" ซ้ำจาก sender เดิมให้เหลือรายการล่าสุดเท่านั้น
    const filtered = [];
    const seenFollows = new Set();

    for (const noti of notifications) {
      if (noti.type === "follow") {
        const key = `${noti.senderId}-${noti.receiverId}`;
        if (!seenFollows.has(key)) {
          seenFollows.add(key);
          filtered.push(noti);
        }
      } else {
        filtered.push(noti);
      }
    }

    res.json(filtered);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 📌 อัปเดตสถานะเป็นอ่านแล้วทั้งหมด
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    await Notification.update(
      { isRead: true },
      {
        where: { receiverId: userId, isRead: false },
      }
    );
    res.json({ message: "All notifications marked as read." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 📌 อัปเดตเฉพาะ notification เดียวเป็นอ่านแล้ว
exports.markOneAsRead = async (req, res) => {
  try {
    const notificationId = req.params.id;
    const updated = await Notification.update(
      { isRead: true },
      {
        where: { notificationId },
      }
    );
    res.json({ message: "Notification marked as read." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 📌 ลบ notification
exports.deleteNotification = async (req, res) => {
  try {
    const notificationId = req.params.id;
    await Notification.destroy({ where: { notificationId } });
    res.json({ message: "Notification deleted." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 📌 ใช้ภายในระบบ: สร้าง notification ใหม่
exports.createNotification = async ({
  senderId,
  receiverId,
  type,
  postId = null,
  commentId = null,
}) => {
  try {
    console.log("✅ TRY CREATE NOTI:", { senderId, receiverId, type });

    if (senderId === receiverId) {
      console.log("⛔ SKIPPED (self notification)");
      return;
    }

    if (type === "like" && postId) {
      await Notification.destroy({
        where: {
          senderId,
          receiverId,
          type: "like",
          postId,
        },
      });
    } else if (type === "comment" && postId) {
      await Notification.destroy({
        where: {
          senderId,
          receiverId,
          type: "comment",
          postId,
          commentId,
        },
      });
    } else if (type === "reply" && postId && commentId) {
      await Notification.destroy({
        where: {
          senderId,
          receiverId,
          type: "reply",
          postId,
          commentId,
        },
      });
    } else if (type === "share" && postId) {
      await Notification.destroy({
        where: {
          senderId,
          receiverId,
          type: "share",
          postId,
        },
      });
    } else if (["follow", "request"].includes(type)) {
      await Notification.destroy({
        where: { senderId, receiverId, type },
      });
    }

    // ✅ สร้าง noti ใหม่
    await Notification.create({
      senderId,
      receiverId,
      type,
      postId,
      commentId,
    });

    if (type === "like") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      // ✅ ตรวจสอบว่าเป็นการไลค์โพสต์ หรือ คอมเมนต์
      if (commentId) {
        await sendPushNotification(
          receiverId,
          "New Like ❤️",
          `${fullName} liked your comment.`,
          "like"
        );
      } else {
        await sendPushNotification(
          receiverId,
          "New Like ❤️",
          `${fullName} liked your post.`,
          "like_comment"
        );
      }
    }
    if (type === "like_comment") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      await sendPushNotification(
        receiverId,
        "New Like ❤️",
        `${fullName} liked your comment.`,
        "like_comment"
      );
    }

    if (type === "comment") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      await sendPushNotification(
        receiverId,
        "New Comment 💬",
        `${fullName} commented on your post.`,
        "comment"
      );
    }
    if (type === "reply") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      await sendPushNotification(
        receiverId,
        "New Reply 🔁",
        `${fullName} replied to your comment.`,
        "reply"
      );
    }
    if (type === "share") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      await sendPushNotification(
        receiverId,
        "New Share 🔄",
        `${fullName} shared your post.`,
        "share"
      );
    }
    if (type === "share_comment") {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      await sendPushNotification(
        receiverId,
        "New Share 🔄",
        `${fullName} shared your comment.`,
        "share_comment"
      );
    }
    if (["follow", "request"].includes(type)) {
      const sender = await User.findByPk(senderId, {
        attributes: ["firstName", "lastName"],
      });

      const fullName = `${sender.firstName} ${sender.lastName}`;

      const notificationTitle =
        type === "follow" ? "New Follower 👥" : "Follow Request ⏳";

      const notificationBody =
        type === "follow"
          ? `${fullName} started following you.`
          : `${fullName} sent you a follow request.`;

      await sendPushNotification(
        receiverId,
        notificationTitle,
        notificationBody,
        type
      );
    }

    console.log("✅ Notification created!");
  } catch (err) {
    console.error("🔥 Error creating notification:", err);
  }
};
