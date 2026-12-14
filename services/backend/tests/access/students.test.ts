import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import type { GetStudentRequestResBody } from '@oodikone/shared/routes/students'
import { initTests, ResponseWithBody } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  noRightsUserHeaders,
} from './helpers'

const STUDENT_IN_RIGHTS = '433237' // KH50_001, which the basic user has rights to
const STUDENT_OUTSIDE_RIGHTS = '499930' // Law bachelor
const NONEXISTENT_STUDENT = '000000000'
const SEARCH_TERM = '999'

describe('Student access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  const search = async (headers: Record<string, string>) => {
    const res = (await expectStatus(
      request(app).get(`/students?searchTerm=${SEARCH_TERM}`).set(headers),
      200
    )) as ResponseWithBody<GetStudentRequestResBody>
    return res.body.map(student => student.studentNumber)
  }

  describe('GET /students', () => {
    it('returns students outside any programme rights to user with full access to student data', async () => {
      const studentNumbers = await search(adminRightsUserHeaders)
      assert.include(studentNumbers, STUDENT_OUTSIDE_RIGHTS)
    })

    it('returns only students the user has rights to', async () => {
      const studentNumbers = await search(basicRightsUserHeaders)
      assert.isNotEmpty(studentNumbers)
      assert.notInclude(studentNumbers, STUDENT_OUTSIDE_RIGHTS)
    })

    it('returns no students to user without programme rights', async () => {
      const studentNumbers = await search(noRightsUserHeaders)
      assert.isEmpty(studentNumbers)
    })
  })

  describe('GET /students/:studentNumber', () => {
    it('allows user with full access to student data', async () => {
      await expectStatus(request(app).get(`/students/${STUDENT_OUTSIDE_RIGHTS}`).set(adminRightsUserHeaders), 200)
    })

    it('allows user with rights to the student', async () => {
      await expectStatus(request(app).get(`/students/${STUDENT_IN_RIGHTS}`).set(basicRightsUserHeaders), 200)
    })

    it('returns 403 for user without rights to the student', async () => {
      await expectForbidden(request(app).get(`/students/${STUDENT_OUTSIDE_RIGHTS}`).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(request(app).get(`/students/${STUDENT_IN_RIGHTS}`).set(noRightsUserHeaders))
    })

    it('returns 403 instead of 404 for nonexistent student to user without full access', async () => {
      await expectForbidden(request(app).get(`/students/${NONEXISTENT_STUDENT}`).set(basicRightsUserHeaders))
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(request(app).get(`/students/${STUDENT_IN_RIGHTS}`))
    })
  })
})
