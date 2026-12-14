import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import type { CourseYearlyStats } from '@oodikone/shared/types/courseYearlyStats'
import { initTests } from '../../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectStatus,
  facultyStatisticsUserHeaders,
  noRightsUserHeaders,
} from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor
const CS_COURSE = 'hy-CU-118023867' // TKT10002

const ANONYMIZED_STUDENT_NUMBER = /^[0-9a-f]{64}$/

const yearlyStatsPath = `/courseyearlystats?courses=${CS_COURSE}&substitutions=false&fromYearCode=72&toYearCode=72`

const studentIdsInYearlyStats = (stats: CourseYearlyStats[]) =>
  stats.flatMap(({ unifyStats }) =>
    unifyStats.statistics.flatMap(({ attempts }) => Object.values(attempts.grades).flat())
  )

describe('Course access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(['/coursesmulti?code=TKT10002', '/coursedetails?courses=hy-CU-118023867'])('GET %s', path => {
    it('allows any logged-in user', async () => {
      await expectStatus(request(app).get(path).set(noRightsUserHeaders), 200)
    })

    it('returns 403 without authentication headers', async () => {
      await expectStatus(request(app).get(path), 403)
    })
  })

  describe('GET /courseyearlystats', () => {
    const getStudentIds = async (headers: Record<string, string>) => {
      const res = await expectStatus(request(app).get(yearlyStatsPath).set(headers), 200)
      const studentIds = studentIdsInYearlyStats(res.body as CourseYearlyStats[])
      assert.isNotEmpty(studentIds, 'No students in yearly stats')
      return studentIds
    }

    it('shows student numbers to user with full access to student data', async () => {
      const studentIds = await getStudentIds(adminRightsUserHeaders)
      assert.isTrue(studentIds.every(id => !ANONYMIZED_STUDENT_NUMBER.test(id)))
    })

    it('shows student numbers to user with rights to any programme', async () => {
      const studentIds = await getStudentIds(basicRightsUserHeaders)
      assert.isTrue(studentIds.every(id => !ANONYMIZED_STUDENT_NUMBER.test(id)))
    })

    it('anonymizes student numbers for user with only courseStatistics role', async () => {
      const studentIds = await getStudentIds(noRightsUserHeaders)
      assert.isTrue(studentIds.every(id => ANONYMIZED_STUDENT_NUMBER.test(id)))
    })

    it('returns 403 for user without courseStatistics role or programme rights', async () => {
      await expectStatus(request(app).get(yearlyStatsPath).set(facultyStatisticsUserHeaders), 403)
    })
  })

  describe('POST and DELETE /course-exclusions', () => {
    const exclusion = (programmeCode: string) => ({
      programmeCode,
      courseGroupIds: [`access-test-group-${Date.now()}`],
      curriculumVersion: 'access-test-curriculum',
    })

    it('allows user with rights to the programme to add and remove an exclusion', async () => {
      const body = exclusion(PROGRAMME_CODE)
      await expectStatus(request(app).post('/course-exclusions').send(body).set(basicRightsUserHeaders), 201)
      await expectStatus(request(app).delete('/course-exclusions').send(body).set(basicRightsUserHeaders), 204)
    })

    it.each(['post', 'delete'] as const)(
      '%s returns 403 for user with rights to a different programme',
      async method => {
        await expectStatus(
          request(app)[method]('/course-exclusions').send(exclusion(OTHER_PROGRAMME_CODE)).set(basicRightsUserHeaders),
          403
        )
      }
    )

    it.each(['post', 'delete'] as const)('%s returns 403 for user without programme rights', async method => {
      await expectStatus(
        request(app)[method]('/course-exclusions').send(exclusion(PROGRAMME_CODE)).set(noRightsUserHeaders),
        403
      )
    })
  })
})
