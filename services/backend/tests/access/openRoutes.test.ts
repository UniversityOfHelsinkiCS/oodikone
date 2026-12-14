import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import { expectForbidden, expectStatus, noRightsUserHeaders } from './helpers'

type OpenRequest = { name: string; send: (app: Express) => request.Test }

const openRequests: OpenRequest[] = [
  { name: 'GET /changelog', send: app => request(app).get('/changelog') },
  { name: 'GET /providers', send: app => request(app).get('/providers') },
  { name: 'GET /semesters/codes', send: app => request(app).get('/semesters/codes') },
  { name: 'GET /curriculum-periods', send: app => request(app).get('/curriculum-periods') },
  { name: 'GET /login', send: app => request(app).get('/login') },
]

describe('Open route access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(openRequests)('$name', ({ send }) => {
    it('allows any logged-in user', async () => {
      await expectStatus(send(app).set(noRightsUserHeaders), 200)
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(send(app))
    })
  })
})
