const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");
const User = require("./User");

const UserProfile = sequelize.define("UserProfile", {
  userId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: User,
      key: "userId",
    },
    onDelete: "CASCADE",
  },
  bio: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  profilePic: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  backgroundImage: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
  },
  isPrivate: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

module.exports = UserProfile;
