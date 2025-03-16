const express = require("express");
const router = express.Router();
const bookmarkController = require("../controllers/bookmark.controller");

router.post("/api/bookmarks/toggle", bookmarkController.toggleBookmark);

router.post(
  "/api/bookmarks/toggle/comment",
  bookmarkController.toggleCommentBookmark
);

module.exports = router;
