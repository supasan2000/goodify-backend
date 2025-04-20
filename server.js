const express = require("express");
const session = require("express-session");
const sequelize = require("./app/configs/database");
const authRoutes = require("./app/routes/auth.routes");
const postRoutes = require("./app/routes/post.routes");
const userRoutes = require("./app/routes/user.routes");
const bookmarkRoutes = require("./app/routes/bookmark.routes");
const commentRoutes = require("./app/routes/comment.routes");
const userProfileRoutes = require("./app/routes/userProfile.routes");
const shareRoutes = require("./app/routes/share.routes");
const followRoutes = require("./app/routes/follow.routes");
const notificationRoutes = require("./app/routes/notification.routes");
const userSettingRoutes = require("./app/routes/userSetting.routes");
const searchRoutes = require("./app/routes/search.routes");
const fcmRoutes = require("./app/routes/fcm.routes");
const adminRoutes = require("./app/routes/admin.routes");
const blockedKeywordRoutes = require("./app/routes/blockedKeyword.routes");
const passport = require("./app/configs/passport");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const { setupCronJobs } = require("./app/utils/cronJobs");
//require("dotenv").config();
const path = require("path");
const dotenv = require("dotenv");
const envPath = path.resolve(
  __dirname,
  `.env.${process.env.NODE_ENV || "development"}`
);
dotenv.config({ path: envPath });

const PORT = process.env.PORT;

const app = express();

const isProduction =
  process.env.NODE_ENV === "production" || process.env.NODE_ENV === "staging";

app.get("/privacy-policy", (req, res) => {
  res.send(`
    <h1>Privacy Policy</h1>
    <p>This is the privacy policy page. Here you can find information about data handling and how to request deletion of your data.</p>
  `);
});

app.post("/privacy-policy", (req, res) => {
  console.log("Data deletion request received:", req.body);

  res.status(200).json({
    message: "Data deletion request received and processed.",
  });
});

app.use(cookieParser());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false, // ไม่บันทึก Session ใหม่ถ้าไม่มีการเปลี่ยนแปลง
    saveUninitialized: false, // ไม่บันทึก Session ที่ไม่มีข้อมูล
    cookie: {
      maxAge: 3600000, // 1hr
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    },
  })
);

app.use(passport.initialize());

app.use(express.json({ limit: "50mb" }));

app.use(authRoutes);
app.use(userRoutes);
app.use(postRoutes);
app.use(bookmarkRoutes);
app.use(commentRoutes);
app.use(userProfileRoutes);
app.use(shareRoutes);
app.use(followRoutes);
app.use(notificationRoutes);
app.use(fcmRoutes);
app.use(userSettingRoutes);
app.use(searchRoutes);
app.use(adminRoutes);
app.use(blockedKeywordRoutes);

setupCronJobs();

console.log(`✅ Loaded env file: ${envPath}`);

sequelize
  //.sync({ force: true })
  //.sync({ alter: true })
  .sync()
  .then(() => {
    console.log("Database synced successfully!");
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.log("Error syncing database:", err.message);
  });
