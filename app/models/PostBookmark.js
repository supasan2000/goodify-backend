const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const Bookmark = sequelize.define(
  "Bookmark",
  {
    bookmarkId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    postId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "PostBookmarks",
    timestamps: false,
  }
);

module.exports = Bookmark;
