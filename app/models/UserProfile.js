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
    type: DataTypes.STRING,
    allowNull: true,
  },
  backgroundImage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  followers: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  following: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  isPrivate: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

module.exports = UserProfile;
