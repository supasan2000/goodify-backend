const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const FacebookStrategy = require("passport-facebook").Strategy;
const User = require("../models/User");
const OAuthCredential = require("../models/OAuthCredential");
const UserProfile = require("../models/UserProfile");
const cloudinary = require("../configs/cloudinary");

// Facebook Strategy
passport.use(
  new FacebookStrategy(
    {
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL: process.env.FACEBOOK_CALLBACK_URL,
      // เปลี่ยน profileFields เป็น fields ที่คุณต้องการ
      profileFields: ["id", "photos", "birthday"],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // ดึงข้อมูลที่ต้องการจาก profile
        // profile.photos: array ของรูปถ้ามี
        const photos =
          profile.photos && profile.photos.length > 0 ? profile.photos : [];
        // gender และ birthday อาจอยู่ใน profile._json (ตรวจสอบจาก log เพื่อให้แน่ใจ)
        const gender =
          profile._json && profile._json.gender ? profile._json.gender : null;
        const birthday =
          profile._json && profile._json.birthday
            ? profile._json.birthday
            : null;
        const defaultFirstName = "firstname";
        const defaultLastName = "lastname";
        const defaultEmail = "user@mail.com";

        // ตัวอย่าง: ค้นหา user โดยใช้ Facebook ID
        let user = await User.findOne({ where: { facebookId: profile.id } });
        if (!user) {
          user = await User.create({
            facebookId: profile.id,
            firstName: defaultFirstName,
            lastName: defaultLastName,
            email: defaultEmail,
            birthday: birthday,
            isVerified: true,
            authProvider: "facebook",
          });
          // สร้าง UserProfile หรือข้อมูลเพิ่มเติมตามที่คุณต้องการ
          await UserProfile.create({
            userId: user.userId,
            profilePic: photos.length > 0 ? photos[0].value : null,
          });
        }

        // บันทึก OAuthCredential เป็นต้น
        await OAuthCredential.create({
          userId: user.userId,
          provider: "facebook",
          accessToken,
        });

        done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);

// Google Strategy พร้อม Cloudinary Integration
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URI,
      scope: [
        "profile",
        "email",
        "https://www.googleapis.com/auth/user.birthday.read",
      ],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // ดึงข้อมูลที่จำเป็นจาก Google profile
        const firstName =
          profile.name && profile.name.givenName
            ? profile.name.givenName
            : null;
        const lastName =
          profile.name && profile.name.familyName
            ? profile.name.familyName
            : null;
        const email =
          profile.emails && profile.emails.length > 0
            ? profile.emails[0].value
            : null;
        const birthDate =
          profile._json && profile._json.birthday
            ? profile._json.birthday
            : null;
        const profilePhoto =
          profile.photos && profile.photos.length > 0
            ? profile.photos[0].value
            : null;

        // ตรวจสอบข้อมูลที่สำคัญ ถ้าไม่ครบให้แจ้ง error
        if (!email || !firstName || !lastName) {
          console.error("ข้อมูลจาก Google API ไม่ครบถ้วน:", {
            firstName,
            lastName,
            email,
          });
          return done(new Error("Incomplete Google profile data"), null);
        }

        // ค้นหาผู้ใช้ในระบบ หากไม่มีให้สร้างใหม่
        let user = await User.findOne({ where: { email } });
        if (!user) {
          user = await User.create({
            firstName,
            lastName,
            email,
            isVerified: true,
            authProvider: "google",
            dateOfBirth: birthDate,
          });
          // สร้าง UserProfile สำหรับ user ใหม่
          await UserProfile.create({
            userId: user.userId,
            profilePic: null, // จะอัปเดตภายหลังหากมีรูปโปรไฟล์จาก Google
          });
        } else if (user.authProvider === "local") {
          // หากผู้ใช้เคยสมัครแบบ local แล้ว ให้เปลี่ยนเป็น google
          user.authProvider = "google";
          await user.save();
        }

        // จัดการ OAuthCredential
        let oauthCredential = await OAuthCredential.findOne({
          where: { userId: user.userId, provider: "google" },
        });
        if (!oauthCredential) {
          await OAuthCredential.create({
            userId: user.userId,
            provider: "google",
            accessToken,
          });
        } else {
          oauthCredential.accessToken = accessToken;
          await oauthCredential.save();
        }

        // หากมีรูปโปรไฟล์จาก Google ให้อัปโหลดไปยัง Cloudinary
        if (profilePhoto) {
          try {
            const uploadResponse = await cloudinary.uploader.upload(
              profilePhoto,
              {
                folder: `users/${user.userId}/profile`,
                resource_type: "auto",
              }
            );
            const cloudinaryProfilePicUrl = uploadResponse.secure_url;
            // อัปเดต UserProfile ด้วย URL รูปที่ได้จาก Cloudinary
            await UserProfile.update(
              { profilePic: cloudinaryProfilePicUrl },
              { where: { userId: user.userId } }
            );
          } catch (uploadErr) {
            console.error(
              "Error uploading profile photo to Cloudinary:",
              uploadErr
            );
          }
        } else {
          console.warn("ไม่พบรูปโปรไฟล์จาก Google API, ใช้ค่า default แทน");
        }

        done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);

// Serialize และ Deserialize
passport.serializeUser((user, done) => {
  done(null, user.userId);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findByPk(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;
