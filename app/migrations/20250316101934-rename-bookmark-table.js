module.exports = {
  up: async (queryInterface, Sequelize) => {
    // เปลี่ยนชื่อ Table
    await queryInterface.renameTable("Bookmarks", "PostBookmarks");

    // เปลี่ยนชื่อ Column
    await queryInterface.renameColumn("PostBookmarks", "bookmarkId", "id");
  },

  down: async (queryInterface, Sequelize) => {
    // ย้อนกลับไปชื่อเดิม
    await queryInterface.renameColumn("PostBookmarks", "id", "bookmarkId");
    await queryInterface.renameTable("PostBookmarks", "Bookmarks");
  },
};
