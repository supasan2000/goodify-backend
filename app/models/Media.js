const { DataTypes } = require("sequelize");
const sequelize = require("../configs/database");
const Post = require("./Post");

const Media = sequelize.define("Media", {
  mediaId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  postId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "Posts",
      key: "postId",
    },
  },
  mediaUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  folderPath: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  mediaType: {
    type: DataTypes.ENUM("Image", "Video"),
    allowNull: false,
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

// Post.hasMany(Media, { foreignKey: "postId", as: "media" });
// Media.belongsTo(Post, { foreignKey: "postId", as: "post" });

module.exports = Media;
