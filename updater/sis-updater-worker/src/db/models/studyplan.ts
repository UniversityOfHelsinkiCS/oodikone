import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import { SISStudyRight } from './SISStudyRight'
import { Student } from './student'

@Table({
  underscored: false,
  modelName: 'studyplan',
  tableName: 'studyplan',
})
export class Studyplan extends Model {
  @PrimaryKey
  @Column({ type: DataType.STRING, allowNull: false })
  declare id: string

  @ForeignKey(() => Student)
  @Column({ type: DataType.STRING, allowNull: false })
  declare studentnumber: string

  @BelongsTo(() => Student, { foreignKey: 'studentnumber', targetKey: 'studentnumber' })
  declare student: Student

  @Column({ type: DataType.STRING, allowNull: false })
  declare programme_code: string

  @Column(DataType.ARRAY(DataType.STRING))
  declare included_courses: string[]

  @Column({ type: DataType.ARRAY(DataType.TEXT), field: 'included_modules' })
  declare includedModules: string[]

  @Column(DataType.STRING)
  declare sisu_id: string

  @Column(DataType.DOUBLE)
  declare completed_credits: number

  @Column(DataType.ARRAY(DataType.STRING))
  declare curriculum_period_ids: string[]

  @Column(DataType.STRING)
  declare sis_study_right_id: string

  @BelongsTo(() => SISStudyRight, { foreignKey: 'sis_study_right_id', targetKey: 'id' })
  declare SISStudyRight: SISStudyRight

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
