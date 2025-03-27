const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const Notification = sequelize.define("Notification", {
  notificationId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  senderId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  receiverId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM(
      "follow",
      "like",
      "share",
      "comment",
      "reply",
      "request",
      "like_comment",
      "share_comment"
    ),
    allowNull: false,
  },
  postId: {
    type: DataTypes.INTEGER,
    allowNull: true, // สำหรับ like/share/comment reply
  },
  commentId: {
    type: DataTypes.INTEGER,
    allowNull: true, // สำหรับ reply
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = Notification;
