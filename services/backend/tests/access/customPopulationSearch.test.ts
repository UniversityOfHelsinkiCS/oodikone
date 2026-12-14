import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type { CustomPopulationSearch } from '@oodikone/shared/models/kone'
import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  facultyStatisticsUserHeaders,
  noRightsUserHeaders,
} from './helpers'

type Headers = Record<string, string>

const ORIGINAL_STUDENTS = ['433237']

const searchBody = { mode: 'studentNumbers', students: ORIGINAL_STUDENTS, programmes: [], year: '' }
const changedBody = { ...searchBody, students: ['457144'] }

const otherUsers: [string, Headers][] = [
  ['admin', adminRightsUserHeaders],
  ['courseStatistics-only user', noRightsUserHeaders],
  ['facultyStatistics-only user', facultyStatisticsUserHeaders],
]

const allUsers: [string, Headers][] = [
  ['admin', adminRightsUserHeaders],
  ['user with programme rights', basicRightsUserHeaders],
  ['courseStatistics-only user', noRightsUserHeaders],
  ['facultyStatistics-only user', facultyStatisticsUserHeaders],
]

describe('Custom population search access', () => {
  let app: Express

  const createSearch = async (headers: Headers) => {
    const res = await expectStatus(
      request(app)
        .post('/custom-population-search')
        .send({ ...searchBody, name: `access-test-${Date.now()}-${Math.random()}` })
        .set(headers),
      200
    )
    return res.body as CustomPopulationSearch
  }

  const listSearches = async (headers: Headers) => {
    const res = await expectStatus(request(app).get('/custom-population-search').set(headers), 200)
    return res.body as CustomPopulationSearch[]
  }

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(allUsers)('Own searches of %s', (_, headers) => {
    it('can save, list, update and delete their own search', async () => {
      const search = await createSearch(headers)
      const path = `/custom-population-search/${search.id}`
      try {
        assert.include(
          (await listSearches(headers)).map(({ id }) => id),
          search.id
        )
        const res = await expectStatus(request(app).put(path).send(changedBody).set(headers), 200)
        assert.deepEqual((res.body as CustomPopulationSearch).students, changedBody.students)
      } finally {
        await expectStatus(request(app).delete(path).set(headers), 200)
      }
    })
  })

  describe('Search of another user', { concurrent: false }, () => {
    let search: CustomPopulationSearch

    const searchPath = () => `/custom-population-search/${search.id}`

    beforeAll(async () => {
      search = await createSearch(basicRightsUserHeaders)
    })

    afterAll(async () => {
      if (search) await request(app).delete(searchPath()).set(basicRightsUserHeaders)
    })

    it.each(otherUsers)('is not listed for %s', async (_, headers) => {
      assert.notInclude(
        (await listSearches(headers)).map(({ id }) => id),
        search.id
      )
    })

    it.each(otherUsers)('cannot be updated or deleted by %s', async (_, headers) => {
      await expectStatus(request(app).put(searchPath()).send(changedBody).set(headers), 404)
      await expectStatus(request(app).delete(searchPath()).set(headers), 404)
    })

    it('stays unchanged after other users try to change it', async () => {
      const ownSearch = (await listSearches(basicRightsUserHeaders)).find(({ id }) => id === search.id)
      assert.isDefined(ownSearch)
      assert.deepEqual(ownSearch.students, ORIGINAL_STUDENTS)
    })
  })

  describe.each([
    ['GET /custom-population-search', (app: Express) => request(app).get('/custom-population-search')],
    ['POST /custom-population-search', (app: Express) => request(app).post('/custom-population-search').send({})],
    ['PUT /custom-population-search/:id', (app: Express) => request(app).put('/custom-population-search/1').send({})],
    ['DELETE /custom-population-search/:id', (app: Express) => request(app).delete('/custom-population-search/1')],
  ] as const)('%s', (_, send) => {
    it('returns 403 without authentication headers', async () => {
      await expectForbidden(send(app))
    })
  })
})
