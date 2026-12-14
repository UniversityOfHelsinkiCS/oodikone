import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectStatus,
  facultyStatisticsUserHeaders,
  noRightsUserHeaders,
} from './helpers'

describe('Close to graduation access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  it('allows user with full access to student data', async () => {
    await expectStatus(request(app).get('/close-to-graduation').set(adminRightsUserHeaders), 200)
  })

  it('allows user with full rights to a programme', async () => {
    await expectStatus(request(app).get('/close-to-graduation').set(basicRightsUserHeaders), 200)
  })

  // TODO: We have no user with the studyGuidanceGroups role
  it.todo('allows user with studyGuidanceGroups role')

  it('returns 403 for user with only facultyStatistics role', async () => {
    await expectStatus(request(app).get('/close-to-graduation').set(facultyStatisticsUserHeaders), 403)
  })

  it('returns 403 for user without programme rights', async () => {
    await expectStatus(request(app).get('/close-to-graduation').set(noRightsUserHeaders), 403)
  })
})
