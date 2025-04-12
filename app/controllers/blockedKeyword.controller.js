const { BlockedKeyword } = require("../models");

exports.getBlockedKeywordsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const keywords = await BlockedKeyword.findAll({
      where: { userId },
      order: [["id", "DESC"]],
    });

    res.status(200).json({ keywords });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createBlockedKeyword = async (req, res) => {
  try {
    const { userId, keyword } = req.body;

    const newKeyword = await BlockedKeyword.create({
      userId,
      keyword,
    });

    res.status(201).json({ keyword: newKeyword });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBlockedKeyword = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await BlockedKeyword.destroy({
      where: { id },
    });

    if (!deleted) {
      return res.status(404).json({ message: "Keyword not found" });
    }

    res.status(200).json({ message: "Keyword deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
