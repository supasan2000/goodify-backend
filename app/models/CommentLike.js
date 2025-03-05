const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const CommentLike = sequelize.define(
  "CommentLike",
  {
    id: {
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
  },
  {
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["commentId", "userId"],
      },
    ],
  }
);

module.exports = CommentLike;
