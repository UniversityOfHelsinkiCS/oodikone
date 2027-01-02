import { Column, CreatedAt, DataType, ForeignKey, Model, PrimaryKey, Table, UpdatedAt } from 'sequelize-typescript'

import { ProgrammeModule } from './programmeModule'

@Table({
  underscored: true,
  modelName: 'programme_module_child',
  tableName: 'programme_module_children',
})
export class ProgrammeModuleChild extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare composite: string

  @ForeignKey(() => ProgrammeModule)
  @Column(DataType.STRING)
  declare parentId: string | null

  @Column(DataType.STRING)
  declare childId: string | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
