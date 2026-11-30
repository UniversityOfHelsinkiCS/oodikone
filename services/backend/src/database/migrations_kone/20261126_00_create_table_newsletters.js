const { DATE, INTEGER, STRING, TEXT, ARRAY, BLOB } = require('sequelize')

module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.createTable('newsletters', {
      id: {
        type: INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: STRING,
      },
      programme_codes: {
        type: ARRAY(TEXT),
        allowNull: false,
      },
      pdf: {
        type: BLOB,
        allowNull: false,
      },
      generated_at: {
        type: DATE,
      },
      created_at: {
        type: DATE,
      },
      updated_at: {
        type: DATE,
      },
    })
  },
  down: async ({ context: queryInterface }) => {
    await queryInterface.dropTable('newsletters')
  },
}
