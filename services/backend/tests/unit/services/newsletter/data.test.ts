import { describe, it, assert, vi } from 'vitest'

import { CloseToGraduationData } from '@oodikone/shared/routes/populations'
import { DegreeProgrammeType } from '@oodikone/shared/types'
import {
  buildProgrammesBeforeOrAfter,
  countCloseToGraduationByProgramme,
  getLatestCancelled,
} from '@/services/newsletter/data'
import { basicStats, graduationStats } from './fixtures'

vi.mock('@/services/analyticsService', () => ({}))
vi.mock('@/services/populations/closeToGraduation', () => ({}))
vi.mock('@/services/studyProgramme', () => ({}))
vi.mock('@/services/studyProgramme/studyProgrammeBasics', () => ({}))
vi.mock('@/services/studyProgramme/studyProgrammeGraduations', () => ({}))

const studentIn = (code: string) => ({ programme: { code } }) as CloseToGraduationData

void describe('Newsletter data', () => {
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

  it('should count close to graduation students per programme', () => {
    const data = {
      bachelor: [studentIn('KH50_001'), studentIn('KH50_005')],
      masterAndLicentiate: [studentIn('KH50_001')],
    }

    assert.deepEqual(countCloseToGraduationByProgramme(data), { KH50_001: 2, KH50_005: 1 })
  })

  it('should take cancelled count of the latest year', () => {
    assert.deepEqual(getLatestCancelled(basicStats), { year: '2025', count: 7 })
  })
})
