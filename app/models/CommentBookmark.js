// models/CommentBookmark.js
const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const CommentBookmark = sequelize.define(
  "CommentBookmark",
  {
    commentBookmarkId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    commentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "CommentBookmarks",
    timestamps: false,
  }
);

module.exports = CommentBookmark;
