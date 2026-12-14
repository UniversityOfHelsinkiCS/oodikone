import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import { expectForbidden, expectStatus, noRightsUserHeaders } from './helpers'

describe('University access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(['allprogressstats', 'allgraduationstats'])('GET /university/%s', path => {
    it('allows any logged-in user', async () => {
      await expectStatus(request(app).get(`/university/${path}`).set(noRightsUserHeaders), 200)
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(request(app).get(`/university/${path}`))
    })
  })
})
