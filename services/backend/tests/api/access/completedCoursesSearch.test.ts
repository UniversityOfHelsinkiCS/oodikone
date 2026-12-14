import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type {
  CompletedCoursesRes,
  SavedCompletedCoursesSearch,
} from '@oodikone/shared/routes/completedCoursesOfStudents'
import { initTests } from '../../utils'
import { adminRightsUserHeaders, basicRightsUserHeaders, expectStatus, noRightsUserHeaders } from './helpers'

const STUDENT_IN_RIGHTS = '433237' // KH50_001, which the basic user has rights to

describe('Completed courses search access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe('POST /completedcoursessearch', () => {
    const search = async (headers: Record<string, string>) => {
      const res = await expectStatus(
        request(app)
          .post('/completedcoursessearch')
          .send({ courseCodes: ['TKT10001'], studentNumbers: [STUDENT_IN_RIGHTS] })
          .set(headers),
        200
      )
      return res.body as CompletedCoursesRes
    }

    it('returns students to user with full access to student data', async () => {
      const { discardedStudentNumbers } = await search(adminRightsUserHeaders)
      assert.notInclude(discardedStudentNumbers, STUDENT_IN_RIGHTS)
    })

    it('returns students the user has rights to', async () => {
      const { discardedStudentNumbers } = await search(basicRightsUserHeaders)
      assert.notInclude(discardedStudentNumbers, STUDENT_IN_RIGHTS)
    })

    it('discards students the user has no rights to', async () => {
      const { students, discardedStudentNumbers } = await search(noRightsUserHeaders)
      assert.isEmpty(students)
      assert.include(discardedStudentNumbers, STUDENT_IN_RIGHTS)
    })
  })

  describe('Saved searches', () => {
    let savedSearch: SavedCompletedCoursesSearch

    const searchPath = () => `/completedcoursessearch/searches/${savedSearch.id}`

    beforeAll(async () => {
      const res = await expectStatus(
        request(app)
          .post('/completedcoursessearch/searches')
          .send({ name: `access-test-${Date.now()}`, courseCodes: ['TKT10001'], studentNumbers: [STUDENT_IN_RIGHTS] })
          .set(basicRightsUserHeaders),
        201
      )
      savedSearch = res.body as SavedCompletedCoursesSearch
    })

    afterAll(async () => {
      if (savedSearch) await request(app).delete(searchPath()).set(basicRightsUserHeaders)
    })

    it('returns the search to its owner', async () => {
      await expectStatus(request(app).get(searchPath()).set(basicRightsUserHeaders), 200)
    })

    it('returns the search to an admin', async () => {
      await expectStatus(request(app).get(searchPath()).set(adminRightsUserHeaders), 200)
    })

    it('hides the search from other users', async () => {
      await expectStatus(request(app).get(searchPath()).set(noRightsUserHeaders), 404)
      const res = await expectStatus(request(app).get('/completedcoursessearch/searches').set(noRightsUserHeaders), 200)
      assert.notInclude(
        (res.body as SavedCompletedCoursesSearch[]).map(({ id }) => id),
        savedSearch.id
      )
    })

    it('does not let other users update or delete the search', async () => {
      await expectStatus(
        request(app).put(searchPath()).send({ courseCodes: [], studentNumbers: [] }).set(noRightsUserHeaders),
        404
      )
      await expectStatus(request(app).delete(searchPath()).set(noRightsUserHeaders), 404)

      const res = await expectStatus(request(app).get(searchPath()).set(basicRightsUserHeaders), 200)
      const { courseCodes, studentNumbers } = res.body as SavedCompletedCoursesSearch
      assert.deepEqual(courseCodes, ['TKT10001'])
      assert.deepEqual(studentNumbers, [STUDENT_IN_RIGHTS])
    })
  })
})
