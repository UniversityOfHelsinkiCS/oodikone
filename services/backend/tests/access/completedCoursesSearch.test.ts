import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type {
  CompletedCoursesRes,
  SavedCompletedCoursesSearch,
} from '@oodikone/shared/routes/completedCoursesOfStudents'
import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  facultyStatisticsUserHeaders,
  noRightsUserHeaders,
} from './helpers'

const STUDENT_IN_RIGHTS = '433237' // KH50_001, which the basic user has rights to

type Headers = Record<string, string>

const usersWithoutProgrammeRights: [string, Headers][] = [
  ['courseStatistics-only user', noRightsUserHeaders],
  ['facultyStatistics-only user', facultyStatisticsUserHeaders],
]

const allUsers: [string, Headers][] = [
  ['admin', adminRightsUserHeaders],
  ['user with programme rights', basicRightsUserHeaders],
  ...usersWithoutProgrammeRights,
]

const searchBody = () => ({
  name: `access-test-${Date.now()}`,
  courseCodes: ['TKT10001'],
  studentNumbers: [STUDENT_IN_RIGHTS],
})

describe('Completed courses search access', () => {
  let app: Express

  const createSearch = async (headers: Headers) => {
    const res = await expectStatus(
      request(app).post('/completedcoursessearch/searches').send(searchBody()).set(headers),
      201
    )
    return res.body as SavedCompletedCoursesSearch
  }

  const listSearchIds = async (headers: Headers) => {
    const res = await expectStatus(request(app).get('/completedcoursessearch/searches').set(headers), 200)
    return (res.body as SavedCompletedCoursesSearch[]).map(({ id }) => id)
  }

  beforeAll(async () => {
    app = await initTests()
  })

  describe('POST /completedcoursessearch', () => {
    const search = async (headers: Headers) => {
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

    it.each(usersWithoutProgrammeRights)('discards students for %s', async (_, headers) => {
      const { students, discardedStudentNumbers } = await search(headers)
      assert.isEmpty(students)
      assert.include(discardedStudentNumbers, STUDENT_IN_RIGHTS)
    })
  })

  describe.each(allUsers)('Own saved searches of %s', (_, headers) => {
    it('can save, list, read, update and delete their own search', async () => {
      const search = await createSearch(headers)
      const path = `/completedcoursessearch/searches/${search.id}`
      try {
        assert.include(await listSearchIds(headers), search.id)
        await expectStatus(request(app).get(path).set(headers), 200)
        const res = await expectStatus(
          request(app)
            .put(path)
            .send({ courseCodes: ['TKT10002'], studentNumbers: [] })
            .set(headers),
          200
        )
        assert.deepEqual((res.body as SavedCompletedCoursesSearch).courseCodes, ['TKT10002'])
      } finally {
        await expectStatus(request(app).delete(path).set(headers), 200)
      }
    })
  })

  describe('Saved search of another user', { concurrent: false }, () => {
    let savedSearch: SavedCompletedCoursesSearch

    const searchPath = () => `/completedcoursessearch/searches/${savedSearch.id}`

    beforeAll(async () => {
      savedSearch = await createSearch(basicRightsUserHeaders)
    })

    afterAll(async () => {
      if (savedSearch) await request(app).delete(searchPath()).set(basicRightsUserHeaders)
    })

    it('can be read by an admin', async () => {
      await expectStatus(request(app).get(searchPath()).set(adminRightsUserHeaders), 200)
    })

    it('is not listed for an admin', async () => {
      assert.notInclude(await listSearchIds(adminRightsUserHeaders), savedSearch.id)
    })

    it('cannot be updated or deleted by an admin', async () => {
      await expectStatus(
        request(app).put(searchPath()).send({ courseCodes: [], studentNumbers: [] }).set(adminRightsUserHeaders),
        404
      )
      await expectStatus(request(app).delete(searchPath()).set(adminRightsUserHeaders), 404)
    })

    it.each(usersWithoutProgrammeRights)('is hidden from %s', async (_, headers) => {
      await expectStatus(request(app).get(searchPath()).set(headers), 404)
      assert.notInclude(await listSearchIds(headers), savedSearch.id)
    })

    it.each(usersWithoutProgrammeRights)('cannot be updated or deleted by %s', async (_, headers) => {
      await expectStatus(request(app).put(searchPath()).send({ courseCodes: [], studentNumbers: [] }).set(headers), 404)
      await expectStatus(request(app).delete(searchPath()).set(headers), 404)
    })

    it('stays unchanged after other users try to change it', async () => {
      const res = await expectStatus(request(app).get(searchPath()).set(basicRightsUserHeaders), 200)
      const { courseCodes, studentNumbers } = res.body as SavedCompletedCoursesSearch
      assert.deepEqual(courseCodes, ['TKT10001'])
      assert.deepEqual(studentNumbers, [STUDENT_IN_RIGHTS])
    })
  })

  describe.each([
    ['POST /completedcoursessearch', (app: Express) => request(app).post('/completedcoursessearch').send({})],
    ['GET /completedcoursessearch/searches', (app: Express) => request(app).get('/completedcoursessearch/searches')],
    [
      'GET /completedcoursessearch/searches/:id',
      (app: Express) => request(app).get('/completedcoursessearch/searches/1'),
    ],
    [
      'POST /completedcoursessearch/searches',
      (app: Express) => request(app).post('/completedcoursessearch/searches').send({}),
    ],
    [
      'PUT /completedcoursessearch/searches/:id',
      (app: Express) => request(app).put('/completedcoursessearch/searches/1').send({}),
    ],
    [
      'DELETE /completedcoursessearch/searches/:id',
      (app: Express) => request(app).delete('/completedcoursessearch/searches/1'),
    ],
  ] as const)('%s', (_, send) => {
    it('returns 403 without authentication headers', async () => {
      await expectForbidden(send(app))
    })
  })
})
