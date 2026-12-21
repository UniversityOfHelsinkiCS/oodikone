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
  declare groupId: string

  @Column(DataType.STRING)
  declare code: string

  @Column(DataType.JSONB)
  declare name: Record<string, string>

  @Column(DataType.BOOLEAN)
  declare isStudyModule: boolean

  @Column(DataType.BOOLEAN)
  declare isPrimary: boolean

  @Default(false)
  @Column({ type: DataType.BOOLEAN, allowNull: false })
  declare isCustom: boolean

  @ForeignKey(() => CourseType)
  @Column(DataType.STRING)
  declare coursetypecode: string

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
  declare maxAttainmentDate: Date

  @Column(DataType.DATE)
  declare minAttainmentDate: Date

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date

  @Column(DataType.JSONB)
  declare substitutionGroups: unknown

  @Column(DataType.JSONB)
  declare validityPeriod: unknown

  @Column(DataType.STRING)
  declare courseUnitType: string
}
