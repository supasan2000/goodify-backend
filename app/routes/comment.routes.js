const express = require("express");
const router = express.Router();
const commentController = require("../controllers/comment.controller");
const authenticate = require("../middleware/authenticate");

// สร้างคอมเมนต์
router.post("/api/posts/:postId/comments", commentController.createComment);
// ดึงคอมเมนต์ของโพสต์
router.get("/api/posts/:postId/comments", commentController.getCommentsByPost);
// comment id
router.get(
  "/api/posts/:postId/comments/:commentId",
  authenticate,
  commentController.getCommentById
);

router.get(
  "/api/public/posts/:postId/comments/:commentId",
  commentController.getCommentByIdPublic
);

router.post(
  "/api/posts/:postId/comments/:commentId/like",
  commentController.toggleCommentLike
);

router.post("/api/comments/:commentId/replies", commentController.createReply);

router.get("/api/comments/:commentId/replies", commentController.fetchReplies);

router.post(
  "/api/comments/:commentId/report",
  authenticate,
  commentController.createReportedComment
);

// ดึง Report Comment ทั้งหมด (ไว้ให้ Admin ดู)
router.get(
  "/api/admin/reported-comments",
  authenticate,
  commentController.getAllReportedComments
);

router.delete(
  "/api/comments/:commentId",
  authenticate,
  commentController.deleteComment
);

router.put(
  "/api/posts/:postId/comments/:commentId",
  authenticate,
  commentController.updateComment
);

module.exports = router;
