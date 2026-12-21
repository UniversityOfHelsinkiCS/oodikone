import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript'

@Table({
  underscored: false,
  timestamps: false,
  modelName: 'studyplan_course',
  tableName: 'studyplan_course',
})
export class StudyplanCourse extends Model {
  @PrimaryKey
  @Column({ type: DataType.STRING, allowNull: false })
  declare studyplan_id: string

  @PrimaryKey
  @Column({ type: DataType.STRING, allowNull: false })
  declare course_id: string
}
