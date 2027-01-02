import { Column, CreatedAt, DataType, ForeignKey, Model, Table, UpdatedAt } from 'sequelize-typescript'

import type { OrganizationShare } from '../../types'
import { Organization } from './organization'

@Table({
  underscored: true,
  modelName: 'course_provider',
  tableName: 'course_providers',
})
export class CourseProvider extends Model {
  // NB: course group id, not course code
  @Column(DataType.STRING)
  declare coursecode: string | null

  @Column(DataType.JSONB)
  declare shares: OrganizationShare[] | null

  @ForeignKey(() => Organization)
  @Column(DataType.STRING)
  declare organizationcode: string | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
