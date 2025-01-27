const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");
const OAuthCredential = require("../models/OAuthCredential");

const FacebookStrategy = require("passport-facebook").Strategy;

passport.use(
  new FacebookStrategy(
    {
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL: process.env.FACEBOOK_CALLBACK_URL,
      profileFields: ["id", "displayName", "emails"],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails ? profile.emails[0].value : null;
        let user = await User.findOne({ where: { email } });

        if (!user) {
          user = await User.create({
            firstName: profile.displayName,
            email,
            isVerified: true,
            authProvider: "facebook",
          });
        }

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

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URI,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({
          where: { email: profile.emails[0].value },
        });

        if (!user) {
          user = await User.create({
            firstName: profile.name.givenName,
            lastName: profile.name.familyName,
            email: profile.emails[0].value,
            isVerified: true,
            authProvider: "google",
          });
        } else if (user.authProvider === "local") {
          user.authProvider = "google";
          await user.save();
        }

        let oauthCredential = await OAuthCredential.findOne({
          where: { userId: user.userId, provider: "google" },
        });

        if (!oauthCredential) {
          await OAuthCredential.create({
            userId: user.userId,
            provider: "google",
            accessToken: accessToken,
          });
        } else {
          oauthCredential.accessToken = accessToken;
          await oauthCredential.save();
        }

        // if (!user.isVerified) {
        //   user.isVerified = true;
        //   await user.save();
        // }

        done(null, user);
      } catch (err) {
        done(err, null);
      }
    }
  )
);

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
