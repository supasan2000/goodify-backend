const sequelize = require("../configs/database");
const User = require("./User");
const Post = require("./Post");
const ReportedPosts = require("./ReportedPosts");
const MutedUsers = require("./MutedUsers");
const BlockedUsers = require("./BlockedUsers");
const PostLike = require("./PostLike");
const Bookmark = require("./Bookmark");
const Comment = require("./Comment");
const CommentMedia = require("./CommentMedia");
const CommentLike = require("./CommentLike");

// User และ Post Relationship
User.hasMany(Post, { foreignKey: "userId", as: "posts" });
Post.belongsTo(User, { foreignKey: "userId", as: "user" });

// สร้าง Association สำหรับ PostLike
// ผู้ใช้ (User) สามารถกดไลค์โพสต์หลายโพสต์ได้
User.hasMany(PostLike, { foreignKey: "userId", as: "postLikes" });
PostLike.belongsTo(User, { foreignKey: "userId", as: "user" });

// โพสต์ (Post) สามารถมีไลค์ได้หลายรายการ
Post.hasMany(PostLike, { foreignKey: "postId", as: "likesList" });
PostLike.belongsTo(Post, { foreignKey: "postId", as: "post" });

// Muted Users Relationship
User.hasMany(MutedUsers, { foreignKey: "userId", as: "mutedUsers" });
User.hasMany(MutedUsers, { foreignKey: "mutedUserId", as: "mutedByUsers" });
MutedUsers.belongsTo(User, { foreignKey: "userId", as: "muter" });
MutedUsers.belongsTo(User, { foreignKey: "mutedUserId", as: "mutedUser" });

// Blocked Users Relationship
User.hasMany(BlockedUsers, { foreignKey: "userId", as: "blockedUsers" });
User.hasMany(BlockedUsers, {
  foreignKey: "blockedUserId",
  as: "blockedByUsers",
});
BlockedUsers.belongsTo(User, { foreignKey: "userId", as: "blocker" });
BlockedUsers.belongsTo(User, {
  foreignKey: "blockedUserId",
  as: "blockedUser",
});

// Reported Posts Relationship
User.hasMany(ReportedPosts, { foreignKey: "reportedBy", as: "reportedPosts" });
ReportedPosts.belongsTo(User, { foreignKey: "reportedBy", as: "reporter" });
Post.hasMany(ReportedPosts, { foreignKey: "postId", as: "reports" });
ReportedPosts.belongsTo(Post, { foreignKey: "postId", as: "reportedPost" });

// ✅ ความสัมพันธ์ User กับ Bookmark (ผู้ใช้สามารถ Bookmark โพสต์หลายโพสต์)
User.hasMany(Bookmark, { foreignKey: "userId", as: "bookmarks" });
Bookmark.belongsTo(User, { foreignKey: "userId", as: "bookmarkedByUser" });

// ✅ ความสัมพันธ์ Post กับ Bookmark (โพสต์สามารถถูก Bookmark ได้หลายครั้ง)
Post.hasMany(Bookmark, { foreignKey: "postId", as: "bookmarkedByUsers" });
Bookmark.belongsTo(Post, { foreignKey: "postId", as: "post" });

// Post กับ Comment
Post.hasMany(Comment, { foreignKey: "postId", as: "comments" });
Comment.belongsTo(Post, { foreignKey: "postId", as: "post" });
// User กับ Comment
User.hasMany(Comment, { foreignKey: "userId", as: "comments" });
Comment.belongsTo(User, { foreignKey: "userId", as: "user" });

// Relationship for Comment Media
Comment.hasMany(CommentMedia, { foreignKey: "commentId", as: "media" });
CommentMedia.belongsTo(Comment, { foreignKey: "commentId", as: "comment" });

Comment.hasMany(CommentLike, { foreignKey: "commentId", as: "likesList" });
CommentLike.belongsTo(Comment, { foreignKey: "commentId", as: "comment" });

User.hasMany(CommentLike, { foreignKey: "userId", as: "commentLikes" });
CommentLike.belongsTo(User, { foreignKey: "userId", as: "user" });

// ✅ สร้างความสัมพันธ์แบบ Self-referencing
Comment.hasMany(Comment, { foreignKey: "parentCommentId", as: "replies" });
Comment.belongsTo(Comment, {
  foreignKey: "parentCommentId",
  as: "parentComment",
});

module.exports = {
  sequelize,
  User,
  Post,
  ReportedPosts,
  MutedUsers,
  BlockedUsers,
  PostLike,
  Bookmark,
  Comment,
  CommentMedia,
  CommentLike,
};
