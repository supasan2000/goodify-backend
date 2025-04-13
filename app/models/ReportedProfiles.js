const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const ReportedProfiles = sequelize.define("ReportedProfiles", {
  reportId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  reportedUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "Users",
      key: "userId",
    },
  },
  reportedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "Users",
      key: "userId",
    },
  },
  reason: {
    type: DataTypes.ENUM(
      "Spam or scam",
      "Harassment or Bullying",
      "Hate Speech",
      "Inappropriate Content",
      "Impersonation"
    ),
    allowNull: false,
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = ReportedProfiles;
