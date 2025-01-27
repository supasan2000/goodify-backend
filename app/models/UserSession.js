const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");
const User = require("./User");

const UserSession = sequelize.define("UserSessions", {
  sessionId: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  refreshToken: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  deviceInfo: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

UserSession.belongsTo(User, { foreignKey: "userId" });
User.hasMany(UserSession, { foreignKey: "userId" });

module.exports = UserSession;
