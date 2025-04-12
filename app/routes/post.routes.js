const express = require("express");
const router = express.Router();
const postController = require("../controllers/post.controller");
const authenticate = require("../middleware/authenticate");

router.get("/api/posts", authenticate, postController.getAllPosts);

//router.get("/api/public/posts", postController.getAllPosts);
router.get("/api/public/posts", postController.getAllPostsPublic);

router.get("/api/posts/:postId", authenticate, postController.getPostById);
router.get("/api/public/posts/:postId", postController.getPostByIdPublic);

router.post("/api/posts", authenticate, postController.createPost);

router.put("/api/posts/:id", authenticate, postController.updatePost);

router.delete("/api/posts/:id", authenticate, postController.deletePost);

router.put(
  "/api/posts/:id/toggleHide",
  authenticate,
  postController.toggleHidePost
);

router.put(
  "/api/posts/:id/commenting",
  authenticate,
  postController.toggleCommenting
);

router.post(
  "/api/posts/:postId/report",
  authenticate,
  postController.reportPost
);

router.post("/api/posts/:id/like", authenticate, postController.likePost);

router.get("/api/posts/user/:userId", postController.getPostsByUserId);

router.get("/api/posts/shared/:userId", postController.getSharedPostsByUser);

router.get(
  "/api/posts/bookmarked/:userId",
  postController.getBookmarkedPostsByUser
);

module.exports = router;
