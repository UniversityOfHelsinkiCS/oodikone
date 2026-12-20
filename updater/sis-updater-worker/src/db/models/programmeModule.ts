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

import { Organization } from './organization'
import { ProgrammeModuleChild } from './programmeModuleChild'

@Table({
  underscored: true,
  modelName: 'programme_module',
  tableName: 'programme_modules',
})
export class ProgrammeModule extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @BelongsToMany(() => ProgrammeModule, {
    as: 'parents',
    through: () => ProgrammeModuleChild,
    foreignKey: 'parentId',
    otherKey: 'childId',
  })
  declare parents: ProgrammeModule[]

  @BelongsToMany(() => ProgrammeModule, {
    as: 'children',
    through: () => ProgrammeModuleChild,
    foreignKey: 'childId',
    otherKey: 'parentId',
  })
  declare children: ProgrammeModule[]

  @Column(DataType.STRING)
  declare group_id: string

  @Column(DataType.STRING)
  declare code: string

  @Column(DataType.JSONB)
  declare name: Record<string, string>

  @Column(DataType.STRING)
  declare type: string

  @Column(DataType.INTEGER)
  declare order: number

  @Column(DataType.STRING)
  declare studyLevel: string

  @ForeignKey(() => Organization)
  @Column(DataType.STRING)
  declare organization_id: string

  @BelongsTo(() => Organization, { foreignKey: 'organization_id' })
  declare organization: Organization

  @Column(DataType.DATE)
  declare valid_from: Date

  @Column(DataType.DATE)
  declare valid_to: Date

  @Column(DataType.ARRAY(DataType.TEXT))
  declare curriculum_period_ids: string[]

  @Column(DataType.STRING)
  declare degreeProgrammeType: string

  @Column(DataType.INTEGER)
  declare minimumCredits: number

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
