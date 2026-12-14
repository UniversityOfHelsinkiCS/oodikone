import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  noRightsUserHeaders,
} from './helpers'

type GuidanceGroupRequest = { name: string; send: (app: Express) => request.Test }

const guidanceGroupRequests: GuidanceGroupRequest[] = [
  { name: 'GET /studyguidancegroups', send: app => request(app).get('/studyguidancegroups') },
  {
    name: 'PUT /studyguidancegroups/:id/tags',
    send: app => request(app).put('/studyguidancegroups/access-test-group/tags').send({ studyProgramme: 'KH50_001' }),
  },
]

describe('Study guidance group access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(guidanceGroupRequests)('$name', ({ send }) => {
    it('returns 403 for user with programme rights but without studyGuidanceGroups role', async () => {
      await expectForbidden(send(app).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(app).set(noRightsUserHeaders))
    })
  })

  it('allows admin to list groups', async () => {
    await expectStatus(request(app).get('/studyguidancegroups').set(adminRightsUserHeaders), 200)
  })

  it('refuses admin to change tags of a group that is not theirs', async () => {
    const res = await expectStatus(
      request(app)
        .put('/studyguidancegroups/access-test-group/tags')
        .send({ studyProgramme: 'KH50_001' })
        .set(adminRightsUserHeaders),
      400
    )
    assert.deepStrictEqual(res.body, { error: 'Access denied' })
  })

  // TODO: We have no user with the studyGuidanceGroups role. Note that editing another user's group returns 400.
  it.todo('allows user with studyGuidanceGroups role to list their groups')
  it.todo('refuses user with studyGuidanceGroups role to change tags of a group that is not theirs')
})
