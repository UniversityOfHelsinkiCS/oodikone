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

import type { Name, StudyTrack } from '../../types'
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
  declare startDate: Date | null

  @Column(DataType.DATE)
  declare endDate: Date | null

  @Column(DataType.BOOLEAN)
  declare graduated: boolean | null

  @Column(DataType.INTEGER)
  declare phase: number | null

  @ForeignKey(() => SISStudyRight)
  @Column(DataType.STRING)
  declare studyRightId: string | null

  @BelongsTo(() => SISStudyRight, { foreignKey: 'studyRightId', targetKey: 'id' })
  declare SISStudyRight: SISStudyRight

  @Column(DataType.STRING)
  declare code: string | null

  @Column(DataType.JSONB)
  declare name: Name | null

  @Column(DataType.JSONB)
  declare studyTrack: StudyTrack | null

  @Column(DataType.STRING)
  declare degreeProgrammeType: string | null

  @CreatedAt
  @Column(DataType.DATE)
  declare createdAt: Date | null

  @UpdatedAt
  @Column(DataType.DATE)
  declare updatedAt: Date | null
}
