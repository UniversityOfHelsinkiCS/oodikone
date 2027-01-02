import {
  BelongsTo,
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  Default,
  ForeignKey,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import type { Name, ValidityPeriod } from '../../types'
import { CourseProvider } from './courseProvider'
import { CourseType } from './courseType'
import { Credit } from './credit'
import { Organization } from './organization'

@Table({
  underscored: true,
  modelName: 'course',
  tableName: 'course',
})
export class Course extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.STRING)
  declare groupId: string | null

  @Column(DataType.STRING)
  declare code: string | null

  @Column(DataType.JSONB)
  declare name: Name | null

  @Column(DataType.BOOLEAN)
  declare isStudyModule: boolean | null

  @Column(DataType.BOOLEAN)
  declare isPrimary: boolean | null

  @Default(false)
  @Column({ type: DataType.BOOLEAN, allowNull: false })
  declare isCustom: boolean

  @ForeignKey(() => CourseType)
  @Column(DataType.STRING)
  declare coursetypecode: string | null

  @BelongsTo(() => CourseType, { foreignKey: 'coursetypecode', targetKey: 'coursetypecode' })
  declare course_type: CourseType

  @BelongsToMany(() => Organization, {
    through: () => CourseProvider,
    foreignKey: 'coursecode',
    otherKey: 'organizationcode',
    sourceKey: 'groupId',
  })
  declare organizations: Organization[]

  @HasMany(() => Credit, { foreignKey: 'course_id' })
  declare credits: Credit[]

  @Column(DataType.DATE)
  declare maxAttainmentDate: Date | null

  @Column(DataType.DATE)
  declare minAttainmentDate: Date | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null

  @Column(DataType.JSONB)
  declare substitutionGroups: string[][] | null

  @Column(DataType.JSONB)
  declare validityPeriod: ValidityPeriod | null

  @Column(DataType.STRING)
  declare courseUnitType: string | null
}
