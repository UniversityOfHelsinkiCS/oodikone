import { describe, it, assert, vi } from 'vitest'

import { DegreeProgrammeType } from '@oodikone/shared/types'
import { buildProgrammesBeforeOrAfter, buildStartingYearStats, SPECIAL_GROUPS } from '@/services/newsletter/data'
import { graduationStats, startingYearRow, startingYearTitles } from './fixtures'

vi.mock('@/services/analyticsService', () => ({}))
vi.mock('@/services/studyProgramme', () => ({}))
vi.mock('@/services/studyProgramme/studyProgrammeBasics', () => ({}))
vi.mock('@/services/studyProgramme/studyProgrammeGraduations', () => ({}))
vi.mock('@/services/studyProgramme/studyRightFinders', () => ({}))
vi.mock('@/services/studyProgramme/studyTrackStats', () => ({}))

void describe('Newsletter data', () => {
  it('should include all study rights like the programme overview does by default', () => {
    assert.strictEqual(SPECIAL_GROUPS, 'SPECIAL_INCLUDED')
  })

  it('should build "continued to" programmes for bachelor programmes without the id column', () => {
    const programmesBeforeOrAfter = buildProgrammesBeforeOrAfter(graduationStats, DegreeProgrammeType.BACHELOR)

    assert.deepEqual(programmesBeforeOrAfter, {
      direction: 'after',
      titles: ['Code', 'Programme', '2023', '2024', '2025'],
      rows: [['MH50_001', 'Matematiikan maisteri', '1', '2', '3']],
    })
  })

  it('should build "came from" programmes for master programmes', () => {
    assert.strictEqual(buildProgrammesBeforeOrAfter(graduationStats, DegreeProgrammeType.MASTER)?.direction, 'before')
  })

  it('should not build programmes before or after for other degree types', () => {
    assert.isNull(buildProgrammesBeforeOrAfter(graduationStats, DegreeProgrammeType.DOCTOR))
  })

  it('should take close to graduation and cancelled of each starting year from the programme rows', () => {
    const stats = buildStartingYearStats({
      years: ['2023 - 2024', '2024 - 2025', 'Total'],
      populationTitles: startingYearTitles,
      mainStatsByYear: {
        '2023 - 2024': [startingYearRow('2023 - 2024', 7, 12), startingYearRow('KH50_001-TRACK', 1, 2)],
        '2024 - 2025': [startingYearRow('KH50_001-TRACK', 3, 4), startingYearRow('2024 - 2025', 8, 2)],
        Total: [startingYearRow('Total', 15, 14)],
      },
    })

    assert.deepEqual(stats, {
      years: ['2023 - 2024', '2024 - 2025'],
      closeToGraduation: [12, 2],
      cancelled: [7, 8],
    })
  })

  it('should find the columns after the graduated columns of a combined programme', () => {
    const titles = startingYearTitles.toSpliced(6, 1, 'Graduated bachelor', 'Graduated master')
    const row = startingYearRow('2023 - 2024', 7, 12).toSpliced(12, 0, 1, '1.0 %')
    const stats = buildStartingYearStats({
      years: ['2023 - 2024'],
      populationTitles: titles,
      mainStatsByYear: { '2023 - 2024': [row] },
    })

    assert.deepEqual(stats, { years: ['2023 - 2024'], closeToGraduation: [12], cancelled: [7] })
  })

  it('should count zero for starting years without a programme row', () => {
    const stats = buildStartingYearStats({
      years: ['2025 - 2026'],
      populationTitles: startingYearTitles,
      mainStatsByYear: {},
    })

    assert.deepEqual(stats, { years: ['2025 - 2026'], closeToGraduation: [0], cancelled: [0] })
  })
})
