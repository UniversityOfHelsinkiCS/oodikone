import dayjs from 'dayjs'
import { assert, describe, it } from 'vitest'

import { getHighestGradeOfCourseBetweenRange, isDateInRange } from '@/common'
import { getCourseAttainmentsInRange } from '@/components/CoursePopulation/util'
import type { FormattedStudent } from '@oodikone/shared/types'

const from = dayjs('2024-08-01').toISOString()
const to = dayjs('2025-07-31').toISOString()

const course = (course_id: string, date: string, grade = '5') =>
  ({ course_id, date: dayjs(date).toDate(), grade, passed: true, credits: 5 }) as FormattedStudent['courses'][number]

describe('isDateInRange', () => {
  it('includes the first and the last day of the range', () => {
    assert.isTrue(isDateInRange(dayjs('2024-08-01').toDate(), from, to))
    assert.isTrue(isDateInRange(dayjs('2025-07-31').toDate(), from, to))
    assert.isTrue(isDateInRange(dayjs('2025-07-31T15:00').toDate(), from, to))
  })

  it('excludes days outside the range', () => {
    assert.isFalse(isDateInRange(dayjs('2024-07-31').toDate(), from, to))
    assert.isFalse(isDateInRange(dayjs('2025-08-01').toDate(), from, to))
  })
})

describe('getCourseAttainmentsInRange', () => {
  it('keeps only attainments of the given courses within the range', () => {
    const student = {
      studentNumber: '1',
      courses: [
        course('A', '2024-08-01'),
        course('A', '2025-07-31'),
        course('A', '2025-08-01'),
        course('B', '2024-09-01'),
      ],
    } as FormattedStudent

    const attainments = getCourseAttainmentsInRange([student], ['A'], from, to).get('1') ?? []

    assert.deepEqual(
      attainments.map(({ date }) => dayjs(date).format('YYYY-MM-DD')),
      ['2024-08-01', '2025-07-31']
    )
  })
})

describe('getHighestGradeOfCourseBetweenRange', () => {
  it('counts an attainment on the last day of the range', () => {
    const courses = [course('A', '2024-09-01', '3'), course('A', '2025-07-31', '5')]
    assert.equal(getHighestGradeOfCourseBetweenRange(courses, from, to)?.grade, '5')
  })
})
