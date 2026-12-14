import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests } from '../../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  deanUserHeaders,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
} from './helpers'

const PROVIDER_CODE = '500-K005' // Provider of KH50_005
const statsPath = `/teachers/stats?providers=${PROVIDER_CODE}&semesterStart=140&semesterEnd=141`

describe('Teacher access', () => {
  let app: Express
  let teacherId: string

  beforeAll(async () => {
    app = await initTests()
    const res = await expectStatus(request(app).get('/teachers?searchTerm=virtanen').set(adminRightsUserHeaders), 200)
    const [teacher] = res.body as { id: string }[]
    assert.isDefined(teacher, 'No teachers found in test data')
    teacherId = teacher.id
  })

  describe.each(['/teachers?searchTerm=virtanen', '/teachers/top?yearcode=74', '/teachers/top/categories'])(
    'GET %s',
    path => {
      it('allows admin', async () => {
        await expectSuccess(request(app).get(path).set(adminRightsUserHeaders))
      })

      it('allows dean', async () => {
        await expectSuccess(request(app).get(path).set(deanUserHeaders))
      })

      it('returns 403 for user with programme rights', async () => {
        await expectStatus(request(app).get(path).set(basicRightsUserHeaders), 403)
      })

      it('returns 403 for user without programme rights', async () => {
        await expectStatus(request(app).get(path).set(noRightsUserHeaders), 403)
      })
    }
  )

  describe('GET /teachers/:id', () => {
    it('allows admin', async () => {
      await expectSuccess(request(app).get(`/teachers/${teacherId}`).set(adminRightsUserHeaders))
    })

    it('allows dean', async () => {
      await expectSuccess(request(app).get(`/teachers/${teacherId}`).set(deanUserHeaders))
    })

    it('returns 403 for user with programme rights', async () => {
      await expectStatus(request(app).get(`/teachers/${teacherId}`).set(basicRightsUserHeaders), 403)
    })

    it('returns 403 for user without programme rights', async () => {
      await expectStatus(request(app).get(`/teachers/${teacherId}`).set(noRightsUserHeaders), 403)
    })
  })

  describe('GET /teachers/stats', () => {
    it('allows admin', async () => {
      await expectSuccess(request(app).get(statsPath).set(adminRightsUserHeaders))
    })

    it('allows dean', async () => {
      await expectSuccess(request(app).get(statsPath).set(deanUserHeaders))
    })

    // TODO: We have no user with the manually given teachers role
    it.todo('allows user with teachers role and rights to all requested providers')
    it.todo('returns 403 for user with teachers role and rights to only some of the requested providers')

    it('returns 403 for user with programme rights but without teachers role', async () => {
      await expectStatus(request(app).get(statsPath).set(basicRightsUserHeaders), 403)
    })

    it('returns 403 for user without programme rights', async () => {
      await expectStatus(request(app).get(statsPath).set(noRightsUserHeaders), 403)
    })
  })

  describe('POST /teachers/top', () => {
    it('returns 403 for dean', async () => {
      await expectStatus(request(app).post('/teachers/top').send({}).set(deanUserHeaders), 403)
    })

    it('returns 403 for user without programme rights', async () => {
      await expectStatus(request(app).post('/teachers/top').send({}).set(noRightsUserHeaders), 403)
    })
  })
})
