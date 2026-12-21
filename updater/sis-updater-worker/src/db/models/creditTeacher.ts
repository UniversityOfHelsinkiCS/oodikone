import { Column, CreatedAt, DataType, ForeignKey, Model, Table, UpdatedAt } from 'sequelize-typescript'

import { Credit } from './credit'
import { Teacher } from './teacher'

@Table({
  underscored: false,
  modelName: 'credit_teacher',
  tableName: 'credit_teachers',
})
export class CreditTeacher extends Model {
  @ForeignKey(() => Credit)
  @Column(DataType.STRING)
  declare credit_id: string

  @ForeignKey(() => Teacher)
  @Column(DataType.STRING)
  declare teacher_id: string

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
