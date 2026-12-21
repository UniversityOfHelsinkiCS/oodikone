import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript'

import { SISStudyRight } from './SISStudyRight'

@Table({
  underscored: true,
  tableName: 'sis_study_right_elements',
})
export class SISStudyRightElement extends Model {
  @PrimaryKey
  @Column(DataType.STRING)
  declare id: string

  @Column(DataType.DATE)
  declare startDate: Date

  @Column(DataType.DATE)
  declare endDate: Date

  @Column(DataType.BOOLEAN)
  declare graduated: boolean

  @Column(DataType.INTEGER)
  declare phase: number

  @ForeignKey(() => SISStudyRight)
  @Column(DataType.STRING)
  declare studyRightId: string

  @BelongsTo(() => SISStudyRight, { foreignKey: 'studyRightId', targetKey: 'id' })
  declare SISStudyRight: SISStudyRight

  @Column(DataType.STRING)
  declare code: string

  @Column(DataType.JSONB)
  declare name: Record<string, string>

  @Column(DataType.JSONB)
  declare studyTrack: unknown

  @Column(DataType.STRING)
  declare degreeProgrammeType: string

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date
}
