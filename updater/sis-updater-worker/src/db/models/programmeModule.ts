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

import type { Name } from '../../types'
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
  declare group_id: string | null

  @Column(DataType.STRING)
  declare code: string | null

  @Column(DataType.JSONB)
  declare name: Name | null

  @Column(DataType.STRING)
  declare type: string | null

  @Column(DataType.INTEGER)
  declare order: number | null

  @Column(DataType.STRING)
  declare studyLevel: string | null

  @ForeignKey(() => Organization)
  @Column(DataType.STRING)
  declare organization_id: string | null

  @BelongsTo(() => Organization, { foreignKey: 'organization_id' })
  declare organization: Organization

  @Column(DataType.DATE)
  declare valid_from: Date | null

  @Column(DataType.DATE)
  declare valid_to: Date | null

  @Column(DataType.ARRAY(DataType.TEXT))
  declare curriculum_period_ids: string[] | null

  @Column(DataType.STRING)
  declare degreeProgrammeType: string | null

  @Column(DataType.INTEGER)
  declare minimumCredits: number | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
