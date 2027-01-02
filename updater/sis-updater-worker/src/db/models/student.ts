import { Column, CreatedAt, DataType, HasMany, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import type { Name } from '../../types'
import { Credit } from './credit'
import { Enrollment } from './enrollment'
import { SISStudyRight } from './SISStudyRight'
import { Studyplan } from './studyplan'

@Table({
  underscored: true,
  modelName: 'student',
  tableName: 'student',
})
export class Student extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare studentnumber: string

  @Column(DataType.STRING)
  declare lastname: string | null

  @Column(DataType.STRING)
  declare firstnames: string | null

  @Column(DataType.STRING)
  declare abbreviatedname: string | null

  @Column(DataType.DATE)
  declare birthdate: Date | null

  @Column(DataType.INTEGER)
  declare creditcount: number | null

  @Column(DataType.DATE)
  declare dateofuniversityenrollment: Date | null

  @Column(DataType.STRING)
  declare email: string | null

  @Column(DataType.STRING)
  declare phone_number: string | null

  @Column(DataType.STRING)
  declare secondary_email: string | null

  @Column(DataType.STRING)
  declare national_student_number: string | null

  @Column(DataType.JSONB)
  declare citizenships: Name[] | null

  @Column(DataType.STRING)
  declare gender_code: string | null

  @Column(DataType.STRING)
  declare sis_person_id: string | null

  @Column(DataType.BOOLEAN)
  declare hasPersonalIdentityCode: boolean | null

  @Column(DataType.STRING)
  declare preferredLanguage: string | null

  @HasMany(() => Credit, { foreignKey: 'student_studentnumber', sourceKey: 'studentnumber' })
  declare credits: Credit[]

  @HasMany(() => Studyplan, { foreignKey: 'studentnumber', sourceKey: 'studentnumber' })
  declare studyplans: Studyplan[]

  @HasMany(() => SISStudyRight, { foreignKey: 'studentNumber', sourceKey: 'studentnumber' })
  declare SISStudyRights: SISStudyRight[]

  @HasMany(() => Enrollment, { foreignKey: 'studentnumber', sourceKey: 'studentnumber' })
  declare enrollments: Enrollment[]

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
