const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");

const BlockedKeyword = sequelize.define("BlockedKeyword", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  keyword: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

module.exports = BlockedKeyword;
