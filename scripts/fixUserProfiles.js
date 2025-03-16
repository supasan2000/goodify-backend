const User = require("../app/models/User");
const UserProfile = require("../app/models/UserProfile");

async function fixUserProfiles() {
  try {
    const users = await User.findAll({ attributes: ["userId"] });

    const missingProfiles = users.map((user) => ({
      userId: user.userId,
      bio: "",
      backgroundImage: "",
    }));

    await UserProfile.bulkCreate(missingProfiles, { ignoreDuplicates: true });

    console.log("✅ UserProfiles updated successfully!");
  } catch (error) {
    console.error("❌ Error updating UserProfiles:", error);
  }
}

fixUserProfiles();
