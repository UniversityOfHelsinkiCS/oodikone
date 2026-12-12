const { ARRAY, BIGINT, DATE, STRING } = require('sequelize')

module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.sequelize.transaction(async transaction => {
      await queryInterface.createTable(
        'completed_courses_searches',
        {
          id: {
            type: BIGINT,
            primaryKey: true,
            autoIncrement: true,
          },
          user_id: {
            type: BIGINT,
            allowNull: false,
          },
          name: {
            type: STRING,
            allowNull: false,
          },
          course_codes: {
            type: ARRAY(STRING),
            allowNull: false,
          },
          student_numbers: {
            type: ARRAY(STRING),
            allowNull: false,
            defaultValue: [],
          },
          created_at: {
            type: DATE,
          },
          updated_at: {
            type: DATE,
          },
        },
        { transaction }
      )
      await queryInterface.addIndex('completed_courses_searches', ['user_id'], { transaction })

      await queryInterface.sequelize.query(
        `
      INSERT INTO completed_courses_searches (user_id, name, course_codes, created_at, updated_at)
      SELECT user_id, name, COALESCE(course_codes, '{}'), created_at, updated_at
      FROM open_uni_population_searches
      WHERE user_id IS NOT NULL AND name IS NOT NULL
    `,
        { transaction }
      )
    })
  },
  down: async ({ context: queryInterface }) => {
    await queryInterface.dropTable('completed_courses_searches')
  },
}
