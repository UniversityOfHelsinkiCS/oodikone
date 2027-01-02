import { Column, CreatedAt, DataType, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import type { Name } from '../../types'

@Table({
  underscored: true,
  modelName: 'semester',
  tableName: 'semesters',
})
export class Semester extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare composite: string

  @Column(DataType.INTEGER)
  declare semestercode: number | null

  @Column(DataType.JSONB)
  declare name: Name | null

  @Column(DataType.DATE)
  declare startdate: Date | null

  @Column(DataType.DATE)
  declare enddate: Date | null

  @Column(DataType.INTEGER)
  declare yearcode: number | null

  @Column(DataType.STRING)
  declare org: string | null

  @Column(DataType.STRING)
  declare yearname: string | null

  @Column(DataType.INTEGER)
  declare termIndex: number | null

  @Column(DataType.INTEGER)
  declare startYear: number | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
