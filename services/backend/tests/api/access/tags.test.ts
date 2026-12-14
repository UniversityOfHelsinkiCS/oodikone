import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type { Tag } from '@oodikone/shared/types'
import { initTests } from '../../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
} from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor

describe('Tag access', () => {
  let app: Express
  let sharedTag: Tag
  let personalTag: Tag

  const getUserId = async (headers: Record<string, string>) => {
    const res = await expectStatus(request(app).get('/login').set(headers), 200)
    return String(res.body.user.id)
  }

  const createTag = async (name: string, personalUserId: string | null) => {
    const res = await expectStatus(
      request(app)
        .post('/tags')
        .send({ tag: { name, personalUserId, studyTrack: PROGRAMME_CODE } })
        .set(basicRightsUserHeaders),
      200
    )
    const tag = (res.body as Tag[]).find(tag => tag.name === name)
    assert.isDefined(tag, `Created tag ${name} was not returned`)
    return tag
  }

  const getTags = async (headers: Record<string, string>) => {
    const res = await expectStatus(request(app).get(`/tags/${PROGRAMME_CODE}`).set(headers), 200)
    return res.body as Tag[] | null
  }

  const getTagIds = async (headers: Record<string, string>) => {
    const tags = await getTags(headers)
    assert.isNotNull(tags, 'Expected tags but got null')
    return tags.map(tag => tag.id)
  }

  beforeAll(async () => {
    app = await initTests()
    sharedTag = await createTag(`access-test-shared-${Date.now()}`, null)
    personalTag = await createTag(`access-test-personal-${Date.now()}`, await getUserId(basicRightsUserHeaders))
  })

  afterAll(async () => {
    for (const tag of [sharedTag, personalTag].filter(Boolean)) {
      await request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders)
    }
  })

  describe('GET /tags/:studyTrack', () => {
    it('returns shared tags to user with rights to the programme', async () => {
      const tagIds = await getTagIds(basicRightsUserHeaders)
      assert.include(tagIds, sharedTag.id)
    })

    it('returns personal tags to their owner', async () => {
      const tagIds = await getTagIds(basicRightsUserHeaders)
      assert.include(tagIds, personalTag.id)
    })

    it('hides personal tags from other users', async () => {
      const tagIds = await getTagIds(adminRightsUserHeaders)
      assert.include(tagIds, sharedTag.id)
      assert.notInclude(tagIds, personalTag.id)
    })

    it('returns null to user without rights to the programme', async () => {
      assert.isNull(await getTags(noRightsUserHeaders))
    })
  })

  describe('POST /tags', () => {
    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(
        request(app)
          .post('/tags')
          .send({ tag: { name: 'access-test-forbidden', personalUserId: null, studyTrack: PROGRAMME_CODE } })
          .set(noRightsUserHeaders),
        403
      )
    })
  })

  describe('DELETE /tags', () => {
    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(request(app).delete('/tags').send({ tag: sharedTag }).set(noRightsUserHeaders), 403)
    })

    // FIXME: personalUserId is read from the request body, so anyone can delete any tag by claiming it as their own
    it.fails('returns 403 for user without rights to the programme claiming the tag is their personal tag', async () => {
      const tag = await createTag(`access-test-claimed-${Date.now()}`, null)
      try {
        const claimedTag = { ...tag, personalUserId: await getUserId(noRightsUserHeaders) }
        await expectStatus(request(app).delete('/tags').send({ tag: claimedTag }).set(noRightsUserHeaders), 403)
      } finally {
        await request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders)
      }
    })
  })

  describe('GET /studenttags/:studyTrack', () => {
    it('allows user with rights to the programme', async () => {
      const res = await expectStatus(
        request(app).get(`/studenttags/${PROGRAMME_CODE}`).set(basicRightsUserHeaders),
        200
      )
      assert.isArray(res.body)
    })

    it('returns null to user without rights to the programme', async () => {
      const res = await expectStatus(request(app).get(`/studenttags/${PROGRAMME_CODE}`).set(noRightsUserHeaders), 200)
      assert.isNull(res.body)
    })
  })

  describe('POST /studenttags', () => {
    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(
        request(app)
          .post('/studenttags')
          .send({ studyTrack: PROGRAMME_CODE, combinedProgramme: '', studentTags: [] })
          .set(noRightsUserHeaders),
        403
      )
    })

    it('returns 403 for user with rights to a different programme', async () => {
      await expectStatus(
        request(app)
          .post('/studenttags')
          .send({ studyTrack: OTHER_PROGRAMME_CODE, combinedProgramme: '', studentTags: [] })
          .set(basicRightsUserHeaders),
        403
      )
    })
  })

  describe('DELETE /studenttags', () => {
    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(
        request(app)
          .delete('/studenttags')
          .send({ studyTrack: PROGRAMME_CODE, combinedProgramme: '', tagId: sharedTag.id, studentNumbers: [] })
          .set(noRightsUserHeaders),
        403
      )
    })
  })

  it('allows user with rights to the programme to delete a shared tag', async () => {
    const tag = await createTag(`access-test-deletable-${Date.now()}`, null)
    await expectSuccess(request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders))
    const tagIds = await getTagIds(basicRightsUserHeaders)
    assert.notInclude(tagIds, tag.id)
  })
})
