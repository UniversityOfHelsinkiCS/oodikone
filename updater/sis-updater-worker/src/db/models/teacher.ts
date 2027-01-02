import { BelongsToMany, Column, CreatedAt, DataType, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import { Credit } from './credit'
import { CreditTeacher } from './creditTeacher'

@Table({
  underscored: true,
  modelName: 'teacher',
  tableName: 'teacher',
})
export class Teacher extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.STRING)
  declare name: string | null

  @BelongsToMany(() => Credit, { through: () => CreditTeacher, foreignKey: 'teacher_id', otherKey: 'credit_id' })
  declare credits: Credit[]

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
