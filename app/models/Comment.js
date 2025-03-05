const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const Comment = sequelize.define("Comment", {
  commentId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  postId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  parentCommentId: {
    // ✅ ใช้ field นี้เพื่อรองรับ reply
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: "Comments",
      key: "commentId",
    },
  },
  likeCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});
module.exports = Comment;
