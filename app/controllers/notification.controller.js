// controllers/notification.controller.js
const Notification = require("../models/Notification");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const UserProfile = require("../models/UserProfile");

// 📌 ดึง notification ทั้งหมดของผู้ใช้ (พร้อม filter)
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status } = req.query; // "read" หรือ "unread"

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

    res.json(notifications);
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
    if (senderId === receiverId) return; // ไม่แจ้งเตือนตัวเอง

    await Notification.create({
      senderId,
      receiverId,
      type,
      postId,
      commentId,
    });
  } catch (err) {
    console.error("Error creating notification:", err);
  }
};
