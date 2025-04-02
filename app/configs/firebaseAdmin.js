// const admin = require("firebase-admin");
// const serviceAccount = require("./goodify-aa76e-firebase-adminsdk-fbsvc-6847a553d8.json");

// if (!admin.apps.length) {
//   admin.initializeApp({
//     credential: admin.credential.cert(serviceAccount),
//   });
// }

// module.exports = admin;

const admin = require("firebase-admin");
const serviceAccount = require("./goodify-aa76e-firebase-adminsdk-fbsvc-6847a553d8.json");

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

module.exports = admin;
