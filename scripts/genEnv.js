const fs = require("fs");

const json = require("../app/configs/goodify-aa76e-firebase-adminsdk-fbsvc-6847a553d8.json");

const privateKey = json.private_key.replace(/\n/g, "\\n");
console.log(`FIREBASE_PRIVATE_KEY="${privateKey}"`);
