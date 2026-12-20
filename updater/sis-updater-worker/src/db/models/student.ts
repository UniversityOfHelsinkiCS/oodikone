import { Column, CreatedAt, DataType, HasMany, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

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
  declare lastname: string

  @Column(DataType.STRING)
  declare firstnames: string

  @Column(DataType.STRING)
  declare abbreviatedname: string

  @Column(DataType.DATE)
  declare birthdate: Date

  @Column(DataType.INTEGER)
  declare creditcount: number

  @Column(DataType.DATE)
  declare dateofuniversityenrollment: Date

  @Column(DataType.STRING)
  declare email: string

  @Column(DataType.STRING)
  declare phone_number: string

  @Column(DataType.STRING)
  declare secondary_email: string

  @Column(DataType.STRING)
  declare national_student_number: string

  @Column(DataType.JSONB)
  declare citizenships: unknown

  @Column(DataType.STRING)
  declare gender_code: string

  @Column(DataType.STRING)
  declare sis_person_id: string

  @Column(DataType.BOOLEAN)
  declare hasPersonalIdentityCode: boolean

  @Column(DataType.STRING)
  declare preferredLanguage: string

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
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
