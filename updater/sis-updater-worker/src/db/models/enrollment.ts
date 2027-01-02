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
  declare studentnumber: string | null

  @BelongsTo(() => Student, { foreignKey: 'studentnumber', targetKey: 'studentnumber' })
  declare student: Student

  @Column(DataType.STRING)
  declare course_code: string | null

  @Column(DataType.STRING)
  declare state: string | null

  @Column(DataType.DATE)
  declare enrollment_date_time: Date | null

  @Column(DataType.STRING)
  declare course_id: string | null

  @Column(DataType.STRING)
  declare semester_composite: string | null

  @Column(DataType.INTEGER)
  declare semestercode: number | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null

  @Column(DataType.BOOLEAN)
  declare is_open: boolean | null

  @Column({ type: DataType.STRING, allowNull: true })
  declare studyright_id: string | null

  @BelongsTo(() => SISStudyRight, { foreignKey: 'studyright_id', targetKey: 'id', constraints: false })
  declare SISStudyRight: SISStudyRight
}
