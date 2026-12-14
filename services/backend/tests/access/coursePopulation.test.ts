import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import type { PopulationstatisticsbycourseResBody } from '@oodikone/shared/routes/populations'
import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  facultyStatisticsUserHeaders,
  noRightsUserHeaders,
} from './helpers'

const MATH_COURSE = 'hy-CU-117375829' // MAT21003, provided by KH50_001

const coursePopulationPath = `/populationstatisticsbycourse?courses=${MATH_COURSE}&from=72&to=72`

describe('Course population access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe('GET /populationstatisticsbycourse', () => {
    const countObfuscatedStudents = async (headers: Record<string, string>) => {
      const res = await expectStatus(request(app).get(coursePopulationPath).set(headers), 200)
      const { students } = res.body as PopulationstatisticsbycourseResBody
      assert.isNotEmpty(students, 'No students in course population')
      return { total: students.length, obfuscated: students.filter(student => student.obfuscated).length }
    }

    it('shows all students to user with full access to student data', async () => {
      const { obfuscated } = await countObfuscatedStudents(adminRightsUserHeaders)
      assert.strictEqual(obfuscated, 0)
    })

    it('shows all students to user with rights to the course provider', async () => {
      const { obfuscated } = await countObfuscatedStudents(basicRightsUserHeaders)
      assert.strictEqual(obfuscated, 0)
    })

    it('shows the same students as full access when no students are obfuscated', async () => {
      const getStudentNumbers = async (headers: Record<string, string>) => {
        const res = await expectStatus(request(app).get(coursePopulationPath).set(headers), 200)
        return (res.body as PopulationstatisticsbycourseResBody).students.map(({ studentNumber }) => studentNumber)
      }
      const [fullAccessStudents, providerRightsStudents] = await Promise.all([
        getStudentNumbers(adminRightsUserHeaders),
        getStudentNumbers(basicRightsUserHeaders),
      ])
      assert.sameMembers(providerRightsStudents, fullAccessStudents)
    })

    it('obfuscates students for user without rights to the course provider or its students', async () => {
      const { total, obfuscated } = await countObfuscatedStudents(noRightsUserHeaders)
      assert.strictEqual(obfuscated, total)
    })

    // FIXME: Unlike courseyearlystats, this returns obfuscated data instead of 403 to facultyStatistics-only users
    it.fails('returns 403 for user without courseStatistics role or programme rights', async () => {
      await expectForbidden(request(app).get(coursePopulationPath).set(facultyStatisticsUserHeaders))
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(request(app).get(coursePopulationPath))
    })
  })
})
