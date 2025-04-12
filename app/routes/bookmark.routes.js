const express = require("express");
const router = express.Router();
const bookmarkController = require("../controllers/bookmark.controller");

router.post("/api/bookmarks/toggle", bookmarkController.toggleBookmark);

router.post(
  "/api/bookmarks/toggle/comment",
  bookmarkController.toggleCommentBookmark
);

router.get(
  "/api/bookmarks/comments/:userId",
  bookmarkController.getBookmarksByUser
);

module.exports = router;
