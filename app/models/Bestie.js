const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");
const User = require("./User");

const Bestie = sequelize.define("Bestie", {
  userId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: User,
      key: "userId",
    },
    onDelete: "CASCADE",
  },
  bestieId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    references: {
      model: User,
      key: "userId",
    },
    onDelete: "CASCADE",
  },
});

module.exports = Bestie;
