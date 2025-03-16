const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const Share = sequelize.define(
  "Share",
  {
    shareId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      // ผู้ใช้ที่แชร์
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    postId: {
      // โพสต์ที่ถูกแชร์ (กรณีแชร์โพสต์)
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    commentId: {
      // คอมเมนต์ที่ถูกแชร์ (กรณีแชร์คอมเมนต์)
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    originalUserId: {
      // เจ้าของโพสต์/คอมเมนต์ต้นฉบับ
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    caption: {
      // ข้อความที่เพิ่มตอนแชร์
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "PostShares",
    timestamps: true,
  }
);

module.exports = Share;
