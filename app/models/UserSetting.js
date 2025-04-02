const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");
const User = require("./User");

const UserSetting = sequelize.define("UserSetting", {
  userId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: User,
      key: "userId",
    },
    onDelete: "CASCADE",
  },
  // ตั้งค่าการแจ้งเตือน
  noti_likes: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  noti_comments: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  noti_sharing: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  noti_follow: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  language: {
    type: DataTypes.STRING,
    defaultValue: "en",
  },
});

module.exports = UserSetting;
