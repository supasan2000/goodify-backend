const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const ReportedProfiles = sequelize.define(
  "ReportedProfiles",
  {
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
    status: {
      type: DataTypes.ENUM("Pending", "Reviewed", "Dismissed"),
      allowNull: false,
      defaultValue: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = ReportedProfiles;
