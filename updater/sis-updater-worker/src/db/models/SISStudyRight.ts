import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import type { SemesterEnrollment, TransferInfo } from '../../types'
import { Credit } from './credit'
import { Enrollment } from './enrollment'
import { SISStudyRightElement } from './SISStudyRightElement'
import { Student } from './student'
import { Studyplan } from './studyplan'

@Table({
  underscored: true,
  tableName: 'sis_study_rights',
})
export class SISStudyRight extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.DATE)
  declare startDate: Date | null

  @Column(DataType.DATE)
  declare endDate: Date | null

  @Column(DataType.DATE)
  declare studyStartDate: Date | null

  @Column(DataType.BOOLEAN)
  declare cancelled: boolean | null

  @ForeignKey(() => Student)
  @Column(DataType.STRING)
  declare studentNumber: string | null

  @BelongsTo(() => Student, { foreignKey: 'studentNumber', targetKey: 'studentnumber' })
  declare student: Student

  @Column(DataType.INTEGER)
  declare extentCode: number | null

  @Column(DataType.STRING)
  declare admissionType: string | null

  @Column(DataType.JSONB)
  declare semesterEnrollments: SemesterEnrollment[] | null

  @Column(DataType.JSONB)
  declare transferInfo: TransferInfo | null

  @Column(DataType.STRING)
  declare facultyCode: string | null

  @Column(DataType.ARRAY(DataType.STRING))
  declare expirationRuleUrns: string[] | null

  @Column(DataType.BOOLEAN)
  declare tvex: boolean | null

  @HasMany(() => Credit, { foreignKey: 'studyright_id', constraints: false })
  declare credits: Credit[]

  @HasMany(() => SISStudyRightElement, { foreignKey: 'studyRightId', sourceKey: 'id' })
  declare SISStudyRightElements: SISStudyRightElement[]

  @HasMany(() => Studyplan, { foreignKey: 'sis_study_right_id', sourceKey: 'id' })
  declare studyplans: Studyplan[]

  @HasMany(() => Enrollment, { foreignKey: 'studyright_id', constraints: false })
  declare enrollments: Enrollment[]

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
