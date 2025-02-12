const express = require("express");
const router = express.Router();
const postController = require("../controllers/post.controller");
const authenticate = require("../middleware/authenticate");
const verifyToken = require("../middleware/verifyToken");

// GET all posts
router.get("/api/posts", postController.getAllPosts);

// GET 1 post
router.get("/api/posts/:postId", postController.getPostById);

// POST create a new post
router.post("/api/posts", postController.createPost);

// PUT update a post by ID
router.put("/api/posts/:id", postController.updatePost);

// DELETE a post by ID
router.delete("/api/posts/:id", postController.deletePost);

// PUT hide post
router.put("/api/posts/:id/hide", postController.hidePost);

// PUT off commenting
router.put("/api/posts/:id/commenting", postController.toggleCommenting);

// POST Report a post
router.post("/api/posts/:postId/report", postController.reportPost);

// Like
router.post("/api/posts/:id/like", authenticate, postController.likePost);

module.exports = router;
