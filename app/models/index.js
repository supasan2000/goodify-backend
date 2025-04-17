const sequelize = require("../configs/database");
const User = require("./User");
const Post = require("./Post");
const ReportedPosts = require("./ReportedPosts");
const MutedUsers = require("./MutedUsers");
const BlockedUsers = require("./BlockedUsers");
const PostLike = require("./PostLike");
const Bookmark = require("./PostBookmark");
const Comment = require("./Comment");
const CommentMedia = require("./CommentMedia");
const CommentLike = require("./CommentLike");
const UserProfile = require("./UserProfile");
const Follow = require("./Follow");
const Share = require("./PostShare");
const CommentShare = require("./CommentShare");
const CommentBookmark = require("./CommentBookmark");
const Notification = require("./Notification");
const FcmToken = require("./FcmToken");
const UserSetting = require("./UserSetting");
const Bestie = require("./Bestie");
const Media = require("./Media");
const ReportedComments = require("./ReportedComments");
const BlockedKeyword = require("./BlockedKeyword");
const ReportedProfiles = require("./ReportedProfiles");

// Reported Profiles Relationship
User.hasMany(ReportedProfiles, {
  foreignKey: "reportedBy",
  as: "reportedProfiles",
});
ReportedProfiles.belongsTo(User, { foreignKey: "reportedBy", as: "reporter" });

User.hasMany(ReportedProfiles, {
  foreignKey: "reportedUserId",
  as: "profileReports",
});
ReportedProfiles.belongsTo(User, {
  foreignKey: "reportedUserId",
  as: "reportedUser",
});

// User สามารถมี BlockedKeyword ได้หลายคำ
User.hasMany(BlockedKeyword, {
  foreignKey: "userId",
  as: "blockedKeywords",
  onDelete: "CASCADE",
  hooks: true,
});

BlockedKeyword.belongsTo(User, { foreignKey: "userId", as: "user" });

// User และ Post Relationship
User.hasMany(Post, {
  foreignKey: "userId",
  as: "posts",
  onDelete: "CASCADE",
  hooks: true,
});
Post.belongsTo(User, { foreignKey: "userId", as: "user" });

// สร้าง Association สำหรับ PostLike
// ผู้ใช้ (User) สามารถกดไลค์โพสต์หลายโพสต์ได้
User.hasMany(PostLike, {
  foreignKey: "userId",
  as: "postLikes",
  onDelete: "CASCADE",
  hooks: true,
});
PostLike.belongsTo(User, { foreignKey: "userId", as: "user" });

// โพสต์ (Post) สามารถมีไลค์ได้หลายรายการ
Post.hasMany(PostLike, { foreignKey: "postId", as: "likesList" });
PostLike.belongsTo(Post, { foreignKey: "postId", as: "post" });

// Muted Users Relationship
User.hasMany(MutedUsers, {
  foreignKey: "userId",
  as: "mutedUsers",
  onDelete: "CASCADE",
  hooks: true,
});
User.hasMany(MutedUsers, {
  foreignKey: "mutedUserId",
  as: "mutedByUsers",
  onDelete: "CASCADE",
  hooks: true,
});
MutedUsers.belongsTo(User, { foreignKey: "userId", as: "muter" });
MutedUsers.belongsTo(User, { foreignKey: "mutedUserId", as: "mutedUser" });

// Blocked Users Relationship
User.hasMany(BlockedUsers, {
  foreignKey: "userId",
  as: "blockedUsers",
  onDelete: "CASCADE",
  hooks: true,
});
User.hasMany(BlockedUsers, {
  foreignKey: "blockedUserId",
  as: "blockedByUsers",
  onDelete: "CASCADE",
  hooks: true,
});
BlockedUsers.belongsTo(User, { foreignKey: "userId", as: "blocker" });
BlockedUsers.belongsTo(User, {
  foreignKey: "blockedUserId",
  as: "blockedUser",
});

// Reported Posts Relationship
User.hasMany(ReportedPosts, { foreignKey: "reportedBy", as: "reportedPosts" });
ReportedPosts.belongsTo(User, { foreignKey: "reportedBy", as: "reporter" });
User.hasMany(ReportedPosts, {
  foreignKey: "reportedUserId",
  as: "postsReports",
});
ReportedPosts.belongsTo(User, {
  foreignKey: "reportedUserId",
  as: "reportedUser",
});
Post.hasMany(ReportedPosts, { foreignKey: "postId", as: "reports" });
ReportedPosts.belongsTo(Post, { foreignKey: "postId", as: "reportedPost" });

// ✅ ความสัมพันธ์ User กับ Bookmark (ผู้ใช้สามารถ Bookmark โพสต์หลายโพสต์)
User.hasMany(Bookmark, {
  foreignKey: "userId",
  as: "bookmarks",
  onDelete: "CASCADE",
  hooks: true,
});
Bookmark.belongsTo(User, { foreignKey: "userId", as: "bookmarkedByUser" });

// ✅ ความสัมพันธ์ Post กับ Bookmark (โพสต์สามารถถูก Bookmark ได้หลายครั้ง)
Post.hasMany(Bookmark, { foreignKey: "postId", as: "bookmarkedByUsers" });
Bookmark.belongsTo(Post, { foreignKey: "postId", as: "post" });

// Post กับ Comment
Post.hasMany(Comment, { foreignKey: "postId", as: "comments" });
Comment.belongsTo(Post, { foreignKey: "postId", as: "post" });
// User กับ Comment
User.hasMany(Comment, {
  foreignKey: "userId",
  as: "comments",
  onDelete: "CASCADE",
  hooks: true,
});
Comment.belongsTo(User, { foreignKey: "userId", as: "user" });

// Relationship for Comment Media
Comment.hasMany(CommentMedia, { foreignKey: "commentId", as: "media" });
CommentMedia.belongsTo(Comment, { foreignKey: "commentId", as: "comment" });

Comment.hasMany(CommentLike, { foreignKey: "commentId", as: "likesList" });
CommentLike.belongsTo(Comment, { foreignKey: "commentId", as: "comment" });

User.hasMany(CommentLike, {
  foreignKey: "userId",
  as: "commentLikes",
  onDelete: "CASCADE",
  hooks: true,
});
CommentLike.belongsTo(User, { foreignKey: "userId", as: "user" });

// ✅ สร้างความสัมพันธ์แบบ Self-referencing
Comment.hasMany(Comment, { foreignKey: "parentCommentId", as: "replies" });
Comment.belongsTo(Comment, {
  foreignKey: "parentCommentId",
  as: "parentComment",
});

// ความสัมพันธ์ระหว่าง User และ UserProfile (One-to-One)
User.hasOne(UserProfile, {
  foreignKey: "userId",
  as: "profile",
  onDelete: "CASCADE",
  hooks: true,
});
UserProfile.belongsTo(User, { foreignKey: "userId", as: "user" });

// ✅ ความสัมพันธ์ Follow (User สามารถติดตามกันได้)
User.hasMany(Follow, {
  foreignKey: "followerId",
  as: "followingList",
  onDelete: "CASCADE",
  hooks: true,
});
User.hasMany(Follow, {
  foreignKey: "followingId",
  as: "followersList",
  onDelete: "CASCADE",
  hooks: true,
});
Follow.belongsTo(User, { foreignKey: "followerId", as: "follower" });
Follow.belongsTo(User, { foreignKey: "followingId", as: "following" });

// ความสัมพันธ์ของ Share
User.hasMany(Share, {
  foreignKey: "userId",
  as: "shares",
  onDelete: "CASCADE",
  hooks: true,
});
Share.belongsTo(User, { foreignKey: "userId", as: "sharer" });

Post.hasMany(Share, { foreignKey: "postId", as: "shares" });
Share.belongsTo(Post, { foreignKey: "postId", as: "sharedPost" });

Comment.hasMany(Share, { foreignKey: "commentId", as: "shares" });
Share.belongsTo(Comment, { foreignKey: "commentId", as: "sharedComment" });

User.hasMany(Share, {
  foreignKey: "originalUserId",
  as: "originalShares",
  onDelete: "CASCADE",
  hooks: true,
});
Share.belongsTo(User, { foreignKey: "originalUserId", as: "originalAuthor" });

// ✅ CommentShare ความสัมพันธ์
User.hasMany(CommentShare, {
  foreignKey: "userId",
  as: "commentShares",
  onDelete: "CASCADE",
  hooks: true,
});
CommentShare.belongsTo(User, { foreignKey: "userId", as: "sharer" });

Comment.hasMany(CommentShare, { foreignKey: "commentId", as: "commentShares" });
CommentShare.belongsTo(Comment, {
  foreignKey: "commentId",
  as: "sharedComment",
});

User.hasMany(CommentShare, {
  foreignKey: "originalUserId",
  as: "originalCommentShares",
  onDelete: "CASCADE",
  hooks: true,
});
CommentShare.belongsTo(User, {
  foreignKey: "originalUserId",
  as: "originalAuthorComment",
});

// User กับ CommentBookmark: ผู้ใช้สามารถ bookmark คอมเมนต์ได้หลายรายการ
User.hasMany(CommentBookmark, {
  foreignKey: "userId",
  as: "commentBookmarks",
  onDelete: "CASCADE",
  hooks: true,
});
CommentBookmark.belongsTo(User, {
  foreignKey: "userId",
  as: "bookmarkedByUser",
});

// Comment กับ CommentBookmark: คอมเมนต์สามารถถูก bookmark โดยผู้ใช้หลายคนได้
Comment.hasMany(CommentBookmark, {
  foreignKey: "commentId",
  as: "commentBookmarks",
});
CommentBookmark.belongsTo(Comment, {
  foreignKey: "commentId",
  as: "bookmarkedComment",
});

// 🔁 ความสัมพันธ์ Notification กับ User (sender, receiver)
User.hasMany(Notification, {
  foreignKey: "senderId",
  as: "sentNotifications",
  onDelete: "CASCADE",
  hooks: true,
});
User.hasMany(Notification, {
  foreignKey: "receiverId",
  as: "receivedNotifications",
  onDelete: "CASCADE",
  hooks: true,
});
Notification.belongsTo(User, { foreignKey: "senderId", as: "sender" });
Notification.belongsTo(User, { foreignKey: "receiverId", as: "receiver" });

// 🔁 ความสัมพันธ์กับ Post (optional)
Post.hasMany(Notification, {
  foreignKey: "postId",
  as: "relatedNotifications",
});
Notification.belongsTo(Post, { foreignKey: "postId", as: "post" });

// 🔁 ความสัมพันธ์กับ Comment (optional)
Comment.hasMany(Notification, {
  foreignKey: "commentId",
  as: "commentNotifications",
});
Notification.belongsTo(Comment, { foreignKey: "commentId", as: "comment" });

User.hasMany(FcmToken, {
  foreignKey: "userId",
  as: "fcmTokens",
  onDelete: "CASCADE",
  hooks: true,
});
FcmToken.belongsTo(User, { foreignKey: "userId", as: "user" });

// ความสัมพันธ์ระหว่าง User กับ UserSetting (One-to-One)
User.hasOne(UserSetting, {
  foreignKey: "userId",
  as: "setting",
  onDelete: "CASCADE",
  hooks: true,
});
UserSetting.belongsTo(User, { foreignKey: "userId", as: "user" });

// สมมติว่าผู้ใช้สามารถมี besties ได้หลายคน
User.belongsToMany(User, {
  through: Bestie,
  as: "besties", // ดึง user.besties = [id, id, id]
  foreignKey: "userId",
  otherKey: "bestieId",
  onDelete: "CASCADE",
  hooks: true,
});

// User has many Bestie record (relationship table)
User.hasMany(Bestie, {
  foreignKey: "userId",
  as: "bestieList", // ชื่อใหม่ เอาไว้ join include ใน controller
  onDelete: "CASCADE",
  hooks: true,
});

// Bestie belongsTo User
Bestie.belongsTo(User, {
  foreignKey: "bestieId",
  as: "bestieUser", // join ไปตาราง User
});

//Media
Post.hasMany(Media, { foreignKey: "postId", as: "media" });
Media.belongsTo(Post, { foreignKey: "postId", as: "post" });

// Reported Comments Relationship
User.hasMany(ReportedComments, {
  foreignKey: "reportedBy",
  as: "reportedComments",
});
ReportedComments.belongsTo(User, { foreignKey: "reportedBy", as: "reporter" });
User.hasMany(ReportedComments, {
  foreignKey: "reportedUserId",
  as: "commentsReports",
});
ReportedComments.belongsTo(User, {
  foreignKey: "reportedUserId",
  as: "reportedUser",
});
Comment.hasMany(ReportedComments, { foreignKey: "commentId", as: "reports" });
ReportedComments.belongsTo(Comment, {
  foreignKey: "commentId",
  as: "reportedComment",
});

module.exports = {
  sequelize,
  User,
  Post,
  Follow,
  Share,
  ReportedPosts,
  ReportedComments,
  MutedUsers,
  BlockedUsers,
  PostLike,
  ReportedProfiles,
  Bookmark,
  Comment,
  CommentMedia,
  CommentLike,
  CommentShare,
  UserProfile,
  CommentBookmark,
  Notification,
  FcmToken,
  UserSetting,
  Bestie,
  Media,
  BlockedKeyword,
};
