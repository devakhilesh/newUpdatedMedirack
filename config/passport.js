const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const db = require("./db");

passport.use(
  "chemist-google",

  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID_CHEMIST,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        if (!profile.emails || !profile.emails.length) {
          return done(new Error("No email found"), null);
        }
        console.log(process.env.GOOGLE_CLIENT_ID_CHEMIST);

        const email = profile.emails[0].value;
        const googleId = profile.id;
        const name = profile.displayName;
        const profilePic = profile.photos?.[0]?.value;

        let user;

        //  Check by google_id
        const [googleRows] = await db.query(
          "SELECT * FROM chemist_shop_details WHERE google_id = ? LIMIT 1",
          [googleId],
        );

        if (googleRows.length > 0) {
          user = googleRows[0];

          // //  UPDATE NAME IF NULL OR EMPTY
          //   if (!user.owner_name) {
          //     await db.query(
          //       `UPDATE chemist_shop_details
          //        SET owner_name = ?, updated_at = NOW()
          //        WHERE id = ?`,
          //       [name, user.id]
          //     );

          //   user.owner_name = name;
          // }

          return done(null, user);
        }

        //  Check by email (existing user → link google)
        const [emailRows] = await db.query(
          "SELECT * FROM chemist_shop_details WHERE email = ? LIMIT 1",
          [email],
        );

        if (emailRows.length > 0) {
          user = emailRows[0];

          //  link google_id with existing user
          await db.query(
            `UPDATE chemist_shop_details 
   SET google_id = ?, owner_name = ?, updated_at = NOW()
   WHERE id = ?`,
            [googleId, name, user.id],
          );

          user.google_id = googleId;

          return done(null, user);
        }

        // Create new user
        const [result] = await db.query(
          `INSERT INTO chemist_shop_details 
  (email, google_id, owner_name, role, status, is_profile_completed, created_at) 
  VALUES (?, ?, ?, 'chemist', 'pending', 0, NOW())`,
          [email, googleId, name],
        );

        const [newUser] = await db.query(
          "SELECT * FROM chemist_shop_details WHERE id = ?",
          [result.insertId],
        );

        user = newUser[0];

        return done(null, user);
      } catch (err) {
        console.error("Google Strategy Error:", err);
        return done(err, null);
      }
    },
  ),
);

passport.use(
  "customer-google",
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID_CUSTOMER,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET_CUSTOMER,
      callbackURL: process.env.GOOGLE_CALLBACK_URL_CUSTOMER,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        if (!profile.emails || !profile.emails.length) {
          return done(new Error("No email found"), null);
        }

        const email = profile.emails[0].value;
        const googleId = profile.id;
        const name = profile.displayName;
        const profilePic = profile.photos?.[0]?.value;

        let user;

        // 🔍 Check by google_id
        const [googleRows] = await db.query(
          "SELECT * FROM customers WHERE google_id = ? LIMIT 1",
          [googleId],
        );

        if (googleRows.length > 0) {
          return done(null, googleRows[0]);
        }

        // 🔍 Check by email
        const [emailRows] = await db.query(
          "SELECT * FROM customers WHERE email = ? LIMIT 1",
          [email],
        );

        if (emailRows.length > 0) {
          user = emailRows[0];

          await db.query(
            `UPDATE customers 
             SET google_id = ?, name = ?, updated_at = NOW()
             WHERE id = ?`,
            [googleId, name, user.id],
          );

          user.google_id = googleId;
          return done(null, user);
        }

        //  Create new customer
        const [result] = await db.query(
          `INSERT INTO customers 
          (email, google_id, name, is_mpin, created_at) 
          VALUES (?, ?, ?, 0, NOW())`,
          [email, googleId, name],
        );

        const [newUser] = await db.query(
          "SELECT * FROM customers WHERE id = ?",
          [result.insertId],
        );

        return done(null, newUser[0]);
      } catch (err) {
        console.error("Customer Google Error:", err);
        return done(err, null);
      }
    },
  ),
);

module.exports = passport;
