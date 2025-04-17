const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const ReportedComments = sequelize.define(
  "ReportedComments",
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
    commentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Comments", // model ชื่อ Comment
        key: "commentId",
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
        "Spam",
        "Harassment or Hate Speech",
        "Violence or Harm",
        "Nudity or Sexual Content",
        "Misinformation",
        "Intellectual Property Violation"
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

module.exports = ReportedComments;
