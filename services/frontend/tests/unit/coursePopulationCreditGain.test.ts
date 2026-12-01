import { assert, describe, it } from 'vitest'

import { groupStudentsByCredits } from '@/components/CoursePopulation/CoursePopulationCreditGainTable/util'

describe('groupStudentsByCredits', () => {
  it('returns an empty list for no students', () => {
    assert.deepEqual(groupStudentsByCredits([]), [])
  })

  it('groups students by credits in descending order of credits', () => {
    const result = groupStudentsByCredits([
      { studentNumber: '1', credits: 4 },
      { studentNumber: '2', credits: 5 },
      { studentNumber: '3', credits: 4 },
      { studentNumber: '4', credits: 10 },
    ])

    assert.deepEqual(result, [
      { credits: 10, studentNumbers: ['4'] },
      { credits: 5, studentNumbers: ['2'] },
      { credits: 4, studentNumbers: ['1', '3'] },
    ])
  })
})
