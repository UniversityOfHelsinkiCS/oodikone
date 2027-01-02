import { Column, CreatedAt, DataType, HasMany, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import type { Name } from '../../types'
import { Course } from './course'

@Table({
  underscored: true,
  modelName: 'course_type',
  tableName: 'course_types',
})
export class CourseType extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare coursetypecode: string

  @Column(DataType.JSONB)
  declare name: Name | null

  @HasMany(() => Course, { foreignKey: 'coursetypecode', sourceKey: 'coursetypecode' })
  declare courses: Course[]

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
