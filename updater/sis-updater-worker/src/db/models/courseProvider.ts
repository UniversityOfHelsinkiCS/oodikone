import { Column, CreatedAt, DataType, ForeignKey, Model, Table, UpdatedAt } from 'sequelize-typescript'

import { Organization } from './organization'

@Table({
  underscored: true,
  modelName: 'course_provider',
  tableName: 'course_providers',
})
export class CourseProvider extends Model {
  // NB: course group id, not course code
  @Column(DataType.STRING)
  declare coursecode: string

  @Column(DataType.JSONB)
  declare shares: unknown

  @ForeignKey(() => Organization)
  @Column(DataType.STRING)
  declare organizationcode: string

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
