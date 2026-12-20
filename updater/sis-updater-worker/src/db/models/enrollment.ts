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
  modelName: 'enrollment',
  tableName: 'enrollment',
})
export class Enrollment extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @ForeignKey(() => Student)
  @Column(DataType.STRING)
  declare studentnumber: string

  @BelongsTo(() => Student, { foreignKey: 'studentnumber', targetKey: 'studentnumber' })
  declare student: Student

  @Column(DataType.STRING)
  declare course_code: string

  @Column(DataType.STRING)
  declare state: string

  @Column(DataType.DATE)
  declare enrollment_date_time: Date

  @Column(DataType.STRING)
  declare course_id: string

  @Column(DataType.STRING)
  declare semester_composite: string

  @Column(DataType.INTEGER)
  declare semestercode: number

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date

  @Column(DataType.BOOLEAN)
  declare is_open: boolean

  @Column({ type: DataType.STRING, allowNull: true })
  declare studyright_id: string | null

  @BelongsTo(() => SISStudyRight, { foreignKey: 'studyright_id', targetKey: 'id', constraints: false })
  declare SISStudyRight: SISStudyRight
}
