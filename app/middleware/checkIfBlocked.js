const { User, BlockedUsers } = require("../models");

async function checkIfBlocked(req, res, next) {
  try {
    const requestedUserId = req.params.userId;
    const viewerId = req.user.userId;

    const user = await User.findOne({
      where: { userId: requestedUserId },
      include: [
        {
          model: BlockedUsers,
          as: "blockedUsers",
          attributes: ["blockedUserId"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const blockedIds = user.blockedUsers.map((b) => b.blockedUserId);

    if (blockedIds.includes(viewerId)) {
      return res.status(403).json({
        message: "Access denied. You are blocked from viewing this profile.",
      });
    }

    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = checkIfBlocked;
