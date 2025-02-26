const express = require("express");
const router = express.Router();
const postController = require("../controllers/post.controller");
const authenticate = require("../middleware/authenticate");
const verifyToken = require("../middleware/verifyToken");

// ✅ GET all posts (ไม่ต้องใช้ verifyToken, เพราะใครก็ดูได้)
router.get("/api/posts", postController.getAllPosts);

// ✅ GET 1 post (ต้องใช้ verifyToken ถ้าต้องการให้เข้าถึงได้เฉพาะผู้ใช้ที่ล็อกอิน)
router.get("/api/posts/:postId", authenticate, postController.getPostById);

// ✅ POST create a new post (ต้องใช้ authenticate เพื่อให้เฉพาะผู้ใช้ที่ล็อกอินสร้างโพสต์ได้)
router.post("/api/posts", authenticate, postController.createPost);

// ✅ PUT update a post by ID (ต้องใช้ authenticate)
router.put("/api/posts/:id", authenticate, postController.updatePost);

// ✅ DELETE a post by ID (ต้องใช้ authenticate)
router.delete("/api/posts/:id", authenticate, postController.deletePost);

// ✅ PUT hide post (ต้องใช้ authenticate)
router.put("/api/posts/:id/hide", authenticate, postController.hidePost);

// ✅ PUT off commenting (ต้องใช้ authenticate)
router.put(
  "/api/posts/:id/commenting",
  authenticate,
  postController.toggleCommenting
);

// ✅ POST Report a post (ต้องใช้ authenticate)
router.post(
  "/api/posts/:postId/report",
  authenticate,
  postController.reportPost
);

// ✅ Like a post (ต้องใช้ authenticate)
router.post("/api/posts/:id/like", authenticate, postController.likePost);

module.exports = router;
