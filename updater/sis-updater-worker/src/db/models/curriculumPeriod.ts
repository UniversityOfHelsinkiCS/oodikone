import { Column, CreatedAt, DataType, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import type { Name } from '../../types'

@Table({
  underscored: true,
  modelName: 'curriculum_period',
  tableName: 'curriculum_periods',
})
export class CurriculumPeriod extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column({ type: DataType.JSONB, allowNull: false })
  declare name: Name

  @Column({ type: DataType.STRING, allowNull: false })
  declare universityOrgId: string

  @Column({ type: DataType.DATE, allowNull: false })
  declare startDate: Date

  @Column({ type: DataType.DATE, allowNull: false })
  declare endDate: Date

  @CreatedAt
  @Column({ type: DataType.DATE, allowNull: false })
  declare createdAt: Date

  @UpdatedAt
  @Column({ type: DataType.DATE, allowNull: false })
  declare updatedAt: Date
}
