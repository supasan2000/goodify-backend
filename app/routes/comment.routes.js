const express = require("express");
const router = express.Router();
const commentController = require("../controllers/comment.controller");

// สร้างคอมเมนต์
router.post("/api/posts/:postId/comments", commentController.createComment);
// ดึงคอมเมนต์ของโพสต์
router.get("/api/posts/:postId/comments", commentController.getCommentsByPost);

module.exports = router;
