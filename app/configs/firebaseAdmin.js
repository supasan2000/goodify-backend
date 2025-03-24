// configs/firebaseAdmin.js
const admin = require("firebase-admin");
const serviceAccount = require("./goodify-aa76e-firebase-adminsdk-fbsvc-ebab881e22.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin;
