// routes/search.routes.js
const express = require("express");
const router = express.Router();
const searchController = require("../controllers/search.controller");
const authenticate = require("../middleware/authenticate");
const verifyToken = require("../middleware/verifyToken");

// Route สำหรับค้นหา (ตัวอย่างใช้ authenticate กับ verifyToken ตามที่คุณมี)
router.get("/api/search", authenticate, searchController.search);

module.exports = router;
