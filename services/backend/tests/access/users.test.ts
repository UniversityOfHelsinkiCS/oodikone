import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import type { GetUsersResBody } from '@oodikone/shared/routes/users'
import { initTests, ResponseWithBody } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
} from './helpers'

// Targets that do not exist, so a broken access check cannot grant anyone real rights
const NONEXISTENT_USERNAME = 'access-test-nonexistent-user'
const NONEXISTENT_UID = '999999999'

type AdminRequest = { name: string; send: (app: Express) => request.Test }

const adminRequests: AdminRequest[] = [
  { name: 'GET /users', send: app => request(app).get('/users') },
  { name: 'GET /users/roles', send: app => request(app).get('/users/roles') },
  { name: 'GET /users/:uid', send: app => request(app).get(`/users/${NONEXISTENT_UID}`) },
  { name: 'GET /users/email/preview', send: app => request(app).get('/users/email/preview') },
  {
    name: 'POST /users/modify-roles',
    send: app =>
      request(app)
        .post('/users/modify-roles')
        .send({ username: NONEXISTENT_USERNAME, roles: { admin: true } }),
  },
  { name: 'POST /users/email', send: app => request(app).post('/users/email').send({}) },
  {
    name: 'POST /users/:uid/elements',
    send: app =>
      request(app)
        .post(`/users/${NONEXISTENT_UID}/elements`)
        .send({ codes: ['KH50_005'] }),
  },
  {
    name: 'DELETE /users/:uid/elements',
    send: app =>
      request(app)
        .delete(`/users/${NONEXISTENT_UID}/elements`)
        .send({ codes: ['KH50_005'] }),
  },
]

describe('User management access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(adminRequests)('$name', ({ send }) => {
    it('returns 403 for user with programme rights', async () => {
      await expectForbidden(send(app).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(app).set(noRightsUserHeaders))
    })
  })

  describe('admin', () => {
    it('can list users', async () => {
      const res = (await expectSuccess(
        request(app).get('/users').set(adminRightsUserHeaders)
      )) as ResponseWithBody<GetUsersResBody>
      assert.isNotEmpty(res.body)
    })

    it('can list roles', async () => {
      await expectSuccess(request(app).get('/users/roles').set(adminRightsUserHeaders))
    })

    it('can preview access email', async () => {
      await expectSuccess(request(app).get('/users/email/preview').set(adminRightsUserHeaders))
    })
  })

  describe('POST /users/language', () => {
    it('lets any logged-in user change their own language', async () => {
      const res = await expectStatus(request(app).get('/login').set(noRightsUserHeaders), 200)
      await expectStatus(
        request(app).post('/users/language').send({ language: res.body.user.language }).set(noRightsUserHeaders),
        204
      )
    })
  })

  it('does not let a non-admin act as an admin with x-show-as-user', async () => {
    await expectForbidden(
      request(app)
        .get('/users')
        .set({ ...basicRightsUserHeaders, 'x-show-as-user': adminRightsUserHeaders.uid })
    )
  })
})
