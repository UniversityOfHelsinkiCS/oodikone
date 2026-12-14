import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  deanUserHeaders,
  expectForbidden,
  expectStatus,
  noRightsUserHeaders,
} from './helpers'

type UpdaterRequest = { name: string; send: (app: Express) => request.Test }

// Only non-admins are sent these, since for an admin they would schedule updates or wipe redis
const updaterRequests: UpdaterRequest[] = [
  { name: 'GET /updater/update/meta', send: app => request(app).get('/updater/update/meta') },
  { name: 'GET /updater/update/students', send: app => request(app).get('/updater/update/students') },
  {
    name: 'POST /updater/update/customlist/:type',
    send: app => request(app).post('/updater/update/customlist/students').send([]),
  },
  { name: 'GET /updater/update/programmes', send: app => request(app).get('/updater/update/programmes') },
  { name: 'GET /updater/refresh_redis_cache', send: app => request(app).get('/updater/refresh_redis_cache') },
  { name: 'GET /updater/nuke_redis', send: app => request(app).get('/updater/nuke_redis') },
  {
    name: 'POST /updater/refresh-teacher-leaderboard',
    send: app => request(app).post('/updater/refresh-teacher-leaderboard'),
  },
  {
    name: 'POST /updater/refresh_degree_programmes_v2',
    send: app => request(app).post('/updater/refresh_degree_programmes_v2'),
  },
  { name: 'POST /updater/refresh_faculties_v2', send: app => request(app).post('/updater/refresh_faculties_v2') },
  {
    name: 'POST /updater/refresh_language_center_data',
    send: app => request(app).post('/updater/refresh_language_center_data'),
  },
  {
    name: 'POST /updater/refresh-close-to-graduation',
    send: app => request(app).post('/updater/refresh-close-to-graduation'),
  },
  { name: 'GET /updater/abort', send: app => request(app).get('/updater/abort') },
  { name: 'GET /updater/jobs', send: app => request(app).get('/updater/jobs') },
  { name: 'DELETE /updater/jobs', send: app => request(app).delete('/updater/jobs') },
]

describe('Updater access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(updaterRequests)('$name', ({ send }) => {
    it('returns 403 for user with programme rights', async () => {
      await expectForbidden(send(app).set(basicRightsUserHeaders))
    })

    it('returns 403 for dean', async () => {
      await expectForbidden(send(app).set(deanUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(app).set(noRightsUserHeaders))
    })
  })

  it('allows admin to list jobs', async () => {
    await expectStatus(request(app).get('/updater/jobs').set(adminRightsUserHeaders), 200)
  })
})
