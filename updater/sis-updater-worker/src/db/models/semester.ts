import { Column, CreatedAt, DataType, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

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
  declare semestercode: number

  @Column(DataType.JSONB)
  declare name: Record<string, string>

  @Column(DataType.DATE)
  declare startdate: Date

  @Column(DataType.DATE)
  declare enddate: Date

  @Column(DataType.INTEGER)
  declare yearcode: number

  @Column(DataType.STRING)
  declare org: string

  @Column(DataType.STRING)
  declare yearname: string

  @Column(DataType.INTEGER)
  declare termIndex: number

  @Column(DataType.INTEGER)
  declare startYear: number

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
