const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const Post = sequelize.define("Post", {
  postId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  visibility: {
    type: DataTypes.ENUM("Public", "Followers", "Besties"),
    defaultValue: "Public",
  },
  isHidden: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isCommentingEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  likes: {
    type: DataTypes.INTEGER,
    allowNull: false,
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

module.exports = Post;
