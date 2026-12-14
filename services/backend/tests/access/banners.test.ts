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

// Users are cached by username, so the admin without grp-toska cannot be tested in the same file
const toskaAdminHeaders = { ...adminRightsUserHeaders, hygroupcn: 'grp-oodikone-users;grp-toska' }

type BannerRequest = { name: string; send: (app: Express) => request.Test }

// Only non-admins are sent these, since for an admin they would create or change banners
const bannerWriteRequests: BannerRequest[] = [
  { name: 'POST /banners/new', send: app => request(app).post('/banners/new').send({}) },
  { name: 'PUT /banners/update', send: app => request(app).put('/banners/update').send({}) },
]

describe('Banner access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe('GET /banners', () => {
    it('allows any logged-in user', async () => {
      await expectStatus(request(app).get('/banners').set(noRightsUserHeaders), 200)
    })
  })

  describe('GET /banners/all', () => {
    it('allows admin in grp-toska', async () => {
      await expectStatus(request(app).get('/banners/all').set(toskaAdminHeaders), 200)
    })

    it('returns 403 for user with programme rights', async () => {
      await expectForbidden(request(app).get('/banners/all').set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(request(app).get('/banners/all').set(noRightsUserHeaders))
    })
  })

  describe.each(bannerWriteRequests)('$name', ({ send }) => {
    it('returns 403 for user with programme rights', async () => {
      await expectForbidden(send(app).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(app).set(noRightsUserHeaders))
    })
  })
})
