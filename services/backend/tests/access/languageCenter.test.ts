import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  languageCenterUserHeaders,
  noRightsUserHeaders,
} from './helpers'

describe('Language center access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  it('allows admin', async () => {
    await expectStatus(request(app).get('/languagecenterdata').set(adminRightsUserHeaders), 200)
  })

  it('allows member of the language center IAM group', async () => {
    await expectStatus(request(app).get('/languagecenterdata').set(languageCenterUserHeaders), 200)
  })

  it('returns 403 for user with programme rights', async () => {
    await expectForbidden(request(app).get('/languagecenterdata').set(basicRightsUserHeaders))
  })

  it('returns 403 for user without programme rights', async () => {
    await expectForbidden(request(app).get('/languagecenterdata').set(noRightsUserHeaders))
  })
})
