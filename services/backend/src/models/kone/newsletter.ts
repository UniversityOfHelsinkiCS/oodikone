import { AutoIncrement, Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript'

import type { Newsletter } from '@oodikone/shared/models/kone'

@Table({
  underscored: true,
  modelName: 'newsletter',
  tableName: 'newsletters',
})
export class NewsletterModel extends Model implements Newsletter {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare id: number

  @Column(DataType.STRING)
  declare title: string

  @Column(DataType.ARRAY(DataType.STRING))
  declare programmeCodes: string[]

  @Column(DataType.BLOB)
  declare pdf: Buffer

  @Column(DataType.NOW)
  declare generatedAt: Date

  declare createdAt: Date

  declare updatedAt: Date
}
