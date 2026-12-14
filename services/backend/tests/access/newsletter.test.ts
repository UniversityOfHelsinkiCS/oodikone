import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  noRightsUserHeaders,
} from './helpers'

const NONEXISTENT_ID = '999999999'

type NewsletterRequest = { name: string; send: (app: Express) => request.Test }

const newsletterRequests: NewsletterRequest[] = [
  { name: 'GET /newsletter', send: app => request(app).get('/newsletter') },
  {
    name: 'GET /newsletter/faculties/:code/programmes',
    send: app => request(app).get('/newsletter/faculties/H50/programmes'),
  },
  { name: 'GET /newsletter/:id/pdf', send: app => request(app).get(`/newsletter/${NONEXISTENT_ID}/pdf`) },
  { name: 'GET /newsletter/:id', send: app => request(app).get(`/newsletter/${NONEXISTENT_ID}`) },
  {
    name: 'POST /newsletter',
    send: app =>
      request(app)
        .post('/newsletter')
        .send({ title: 'access-test', programmeCodes: ['KH50_005'] }),
  },
  {
    name: 'PUT /newsletter/:id',
    send: app => request(app).put(`/newsletter/${NONEXISTENT_ID}`).send({ title: 'access-test' }),
  },
  { name: 'DELETE /newsletter/:id', send: app => request(app).delete(`/newsletter/${NONEXISTENT_ID}`) },
]

describe('Newsletter access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(newsletterRequests)('$name', ({ send }) => {
    it('returns 403 for user with programme rights', async () => {
      await expectForbidden(send(app).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(app).set(noRightsUserHeaders))
    })
  })

  it('allows admin to list newsletters', async () => {
    await expectStatus(request(app).get('/newsletter').set(adminRightsUserHeaders), 200)
  })
})
