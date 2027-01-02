import {
  BelongsToMany,
  Column,
  CreatedAt,
  DataType,
  HasMany,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import type { Name } from '../../types'
import { Course } from './course'
import { CourseProvider } from './courseProvider'
import { ProgrammeModule } from './programmeModule'

@Table({
  underscored: true,
  modelName: 'organization',
  tableName: 'organization',
})
export class Organization extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.STRING)
  declare code: string | null

  @Column(DataType.JSONB)
  declare name: Name | null

  @Column(DataType.STRING)
  declare parent_id: string | null

  @HasMany(() => Organization, { foreignKey: 'parent_id', as: 'children' })
  declare children: Organization[]

  @HasMany(() => ProgrammeModule, { foreignKey: 'organization_id' })
  declare programme_modules: ProgrammeModule[]

  @BelongsToMany(() => Course, {
    through: () => CourseProvider,
    foreignKey: 'organizationcode',
    otherKey: 'coursecode',
    targetKey: 'groupId',
  })
  declare courses: Course[]

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
