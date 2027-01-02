import {
  BelongsTo,
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import { Course } from './course'
import { CreditTeacher } from './creditTeacher'
import { CreditType } from './creditType'
import { Semester } from './semester'
import { SISStudyRight } from './SISStudyRight'
import { Student } from './student'
import { Teacher } from './teacher'

@Table({
  underscored: false,
  modelName: 'credit',
  tableName: 'credit',
})
export class Credit extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.STRING)
  declare grade: string | null

  @ForeignKey(() => Student)
  @Column(DataType.STRING)
  declare student_studentnumber: string | null

  @BelongsTo(() => Student, { foreignKey: 'student_studentnumber', targetKey: 'studentnumber' })
  declare student: Student

  @Column(DataType.DOUBLE)
  declare credits: number | null

  @Column(DataType.DATE)
  declare createdate: Date | null

  @ForeignKey(() => CreditType)
  @Column(DataType.INTEGER)
  declare credittypecode: number | null

  @BelongsTo(() => CreditType, { foreignKey: 'credittypecode', targetKey: 'credittypecode' })
  declare credit_type: CreditType

  @Column(DataType.DATE)
  declare attainment_date: Date | null

  @Column(DataType.STRING)
  declare course_code: string | null

  @ForeignKey(() => Course)
  @Column(DataType.STRING)
  declare course_id: string | null

  @BelongsTo(() => Course, { foreignKey: 'course_id' })
  declare course: Course

  @ForeignKey(() => Semester)
  @Column({ type: DataType.STRING, allowNull: false })
  declare semester_composite: string

  @BelongsTo(() => Semester, { foreignKey: { name: 'semester_composite', allowNull: false } })
  declare semester: Semester

  @Column(DataType.INTEGER)
  declare semestercode: number | null

  @Column(DataType.BOOLEAN)
  declare isStudyModule: boolean | null

  @Column(DataType.STRING)
  declare org: string | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null

  @Column(DataType.STRING)
  declare language: string | null

  @Column(DataType.BOOLEAN)
  declare is_open: boolean | null

  @Column({ type: DataType.STRING, allowNull: true })
  declare studyright_id: string | null

  @BelongsTo(() => SISStudyRight, { foreignKey: 'studyright_id', targetKey: 'id', constraints: false })
  declare SISStudyRight: SISStudyRight

  @BelongsToMany(() => Teacher, { through: () => CreditTeacher, foreignKey: 'credit_id', otherKey: 'teacher_id' })
  declare teachers: Teacher[]

  static notUnnecessary: (credit: Pick<Credit, 'credits'>) => boolean

  static passed: (credit: Pick<Credit, 'credittypecode'>) => boolean

  static failed: (credit: Pick<Credit, 'credittypecode'>) => boolean

  static improved: (credit: Pick<Credit, 'credittypecode'>) => boolean
}
