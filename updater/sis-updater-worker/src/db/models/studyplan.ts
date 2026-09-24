import { Model, ARRAY, DATE, DOUBLE, STRING, TEXT } from 'sequelize'

import { dbConnections } from '../connection'

class Studyplan extends Model {
  [key: string]: any
}

Studyplan.init(
  {
    id: {
      primaryKey: true,
      type: STRING,
      allowNull: false,
    },
    studentnumber: {
      type: STRING,
      references: {
        model: 'student',
        key: 'studentnumber',
      },
      onUpdate: 'cascade',
      onDelete: 'cascade',
      allowNull: false,
    },
    programme_code: {
      type: STRING,
      allowNull: false,
    },
    included_courses: {
      type: ARRAY(STRING),
    },
    includedModules: {
      type: ARRAY(TEXT),
      field: 'included_modules',
    },
    sisu_id: {
      type: STRING,
    },
    completed_credits: {
      type: DOUBLE,
    },
    curriculum_period_ids: {
      type: ARRAY(STRING),
    },
    sis_study_right_id: {
      type: STRING,
    },
    createdAt: {
      type: DATE,
    },
    updatedAt: {
      type: DATE,
    },
  },
  {
    underscored: false,
    sequelize: dbConnections.sequelize,
    modelName: 'studyplan',
    tableName: 'studyplan',
  }
)

export default Studyplan
