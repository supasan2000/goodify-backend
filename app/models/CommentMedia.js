// models/CommentMedia.js
const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const CommentMedia = sequelize.define("CommentMedia", {
  commentMediaId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  commentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  mediaUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  folderPath: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  mediaType: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

module.exports = CommentMedia;
