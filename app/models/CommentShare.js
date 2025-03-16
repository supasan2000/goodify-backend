const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const CommentShare = sequelize.define(
  "CommentShare",
  {
    shareId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    commentId: {
      type: DataTypes.INTEGER,
      allowNull: false, // ✅ แชร์คอมเมนต์ต้องมี commentId
    },
    originalUserId: {
      type: DataTypes.INTEGER,
      allowNull: false, // ✅ เจ้าของคอมเมนต์ต้นฉบับ
    },
    caption: {
      type: DataTypes.TEXT,
      allowNull: true, // ✅ ข้อความขณะแชร์
    },
  },
  {
    tableName: "CommentShares",
    timestamps: true,
  }
);

module.exports = CommentShare;
