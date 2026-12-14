import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type { Tag } from '@oodikone/shared/types'
import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
} from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor
const STUDENT_IN_PROGRAMME = '433237'

const fullAccessUsers: [string, Record<string, string>][] = [
  ['user with full access to student data', adminRightsUserHeaders],
  ['user with rights to the programme', basicRightsUserHeaders],
]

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

  const studentTagBody = (tagId: string, studyTrack = PROGRAMME_CODE) => ({
    studyTrack,
    combinedProgramme: '',
    studentTags: [{ tagId, studentNumber: STUDENT_IN_PROGRAMME }],
  })

  const studentTagDeleteBody = (tagId: string, studyTrack = PROGRAMME_CODE) => ({
    studyTrack,
    combinedProgramme: '',
    tagId,
    studentNumbers: [STUDENT_IN_PROGRAMME],
  })

  const getStudentTagIds = async (headers: Record<string, string>) => {
    const res = await expectStatus(request(app).get(`/studenttags/${PROGRAMME_CODE}`).set(headers), 200)
    assert.isNotNull(res.body, 'Expected student tags but got null')
    return (res.body as { tagId: string; studentNumber: string }[])
      .filter(({ studentNumber }) => studentNumber === STUDENT_IN_PROGRAMME)
      .map(({ tagId }) => tagId)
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

    it('returns null to user with rights to a different programme', async () => {
      const res = await expectStatus(request(app).get(`/tags/${OTHER_PROGRAMME_CODE}`).set(basicRightsUserHeaders), 200)
      assert.isNull(res.body)
    })
  })

  describe('POST /tags', () => {
    it.each(fullAccessUsers)('allows %s to create and delete a tag', async (_, headers) => {
      const name = `access-test-own-${Date.now()}-${Math.random()}`
      const res = await expectStatus(
        request(app)
          .post('/tags')
          .send({ tag: { name, personalUserId: null, studyTrack: PROGRAMME_CODE } })
          .set(headers),
        200
      )
      const tag = (res.body as Tag[]).find(tag => tag.name === name)
      assert.isDefined(tag)
      await expectStatus(request(app).delete('/tags').send({ tag }).set(headers), 200)
      assert.notInclude(await getTagIds(headers), tag.id)
    })

    it('returns 403 for user with rights to a different programme', async () => {
      await expectForbidden(
        request(app)
          .post('/tags')
          .send({ tag: { name: 'access-test-forbidden', personalUserId: null, studyTrack: OTHER_PROGRAMME_CODE } })
          .set(basicRightsUserHeaders)
      )
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectForbidden(
        request(app)
          .post('/tags')
          .send({ tag: { name: 'access-test-forbidden', personalUserId: null, studyTrack: PROGRAMME_CODE } })
          .set(noRightsUserHeaders)
      )
    })
  })

  describe('DELETE /tags', () => {
    it('returns 403 for user with rights to a different programme', async () => {
      const name = `access-test-other-${Date.now()}`
      const res = await expectStatus(
        request(app)
          .post('/tags')
          .send({ tag: { name, personalUserId: null, studyTrack: OTHER_PROGRAMME_CODE } })
          .set(adminRightsUserHeaders),
        200
      )
      const tag = (res.body as Tag[]).find(tag => tag.name === name)
      assert.isDefined(tag)
      try {
        await expectForbidden(request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders))
      } finally {
        await request(app).delete('/tags').send({ tag }).set(adminRightsUserHeaders)
      }
    })

    it('uses the stored programme instead of the one in the request', async () => {
      await expectForbidden(
        request(app)
          .delete('/tags')
          .send({ tag: { ...sharedTag, studyTrack: OTHER_PROGRAMME_CODE } })
          .set(noRightsUserHeaders)
      )
      assert.include(await getTagIds(basicRightsUserHeaders), sharedTag.id)
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectForbidden(request(app).delete('/tags').send({ tag: sharedTag }).set(noRightsUserHeaders))
    })

    it('returns 403 for user without rights to the programme claiming the tag is their personal tag', async () => {
      const tag = await createTag(`access-test-claimed-${Date.now()}`, null)
      try {
        const claimedTag = { ...tag, personalUserId: await getUserId(noRightsUserHeaders) }
        await expectForbidden(request(app).delete('/tags').send({ tag: claimedTag }).set(noRightsUserHeaders))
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

    it('allows admin', async () => {
      const res = await expectStatus(
        request(app).get(`/studenttags/${PROGRAMME_CODE}`).set(adminRightsUserHeaders),
        200
      )
      assert.isArray(res.body)
    })

    it('returns null to user without rights to the programme', async () => {
      const res = await expectStatus(request(app).get(`/studenttags/${PROGRAMME_CODE}`).set(noRightsUserHeaders), 200)
      assert.isNull(res.body)
    })

    it('returns null to user with rights to a different programme', async () => {
      const res = await expectStatus(
        request(app).get(`/studenttags/${OTHER_PROGRAMME_CODE}`).set(basicRightsUserHeaders),
        200
      )
      assert.isNull(res.body)
    })
  })

  describe('POST /studenttags', () => {
    it.each(fullAccessUsers)('allows %s to tag and untag a student', async (_, headers) => {
      const tag = await createTag(`access-test-student-${Date.now()}-${Math.random()}`, null)
      try {
        await expectStatus(request(app).post('/studenttags').send(studentTagBody(tag.id)).set(headers), 204)
        assert.include(await getStudentTagIds(headers), tag.id)
        await expectStatus(request(app).delete('/studenttags').send(studentTagDeleteBody(tag.id)).set(headers), 204)
        assert.notInclude(await getStudentTagIds(headers), tag.id)
      } finally {
        await request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders)
      }
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectForbidden(
        request(app)
          .post('/studenttags')
          .send({ studyTrack: PROGRAMME_CODE, combinedProgramme: '', studentTags: [] })
          .set(noRightsUserHeaders)
      )
    })

    it('returns 403 for user with rights to a different programme', async () => {
      await expectForbidden(
        request(app)
          .post('/studenttags')
          .send({ studyTrack: OTHER_PROGRAMME_CODE, combinedProgramme: '', studentTags: [] })
          .set(basicRightsUserHeaders)
      )
    })
  })

  describe('DELETE /studenttags', () => {
    it('returns 403 for user with rights to a different programme', async () => {
      await expectForbidden(
        request(app)
          .delete('/studenttags')
          .send(studentTagDeleteBody(sharedTag.id, OTHER_PROGRAMME_CODE))
          .set(basicRightsUserHeaders)
      )
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectForbidden(
        request(app)
          .delete('/studenttags')
          .send({ studyTrack: PROGRAMME_CODE, combinedProgramme: '', tagId: sharedTag.id, studentNumbers: [] })
          .set(noRightsUserHeaders)
      )
    })
  })

  it('allows user with rights to the programme to delete a shared tag', async () => {
    const tag = await createTag(`access-test-deletable-${Date.now()}`, null)
    await expectSuccess(request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders))
    const tagIds = await getTagIds(basicRightsUserHeaders)
    assert.notInclude(tagIds, tag.id)
  })

  it('returns the remaining tags with own personal tags after a delete', async () => {
    const tag = await createTag(`access-test-response-${Date.now()}`, null)
    const res = await expectStatus(request(app).delete('/tags').send({ tag }).set(basicRightsUserHeaders), 200)
    const tagIds = (res.body as Tag[]).map(({ id }) => id)
    assert.notInclude(tagIds, tag.id)
    assert.include(tagIds, personalTag.id)
  })

  describe.each([
    ['GET /tags/:studyTrack', (app: Express) => request(app).get(`/tags/${PROGRAMME_CODE}`)],
    ['POST /tags', (app: Express) => request(app).post('/tags').send({})],
    ['DELETE /tags', (app: Express) => request(app).delete('/tags').send({})],
    ['GET /studenttags/:studyTrack', (app: Express) => request(app).get(`/studenttags/${PROGRAMME_CODE}`)],
    ['POST /studenttags', (app: Express) => request(app).post('/studenttags').send({})],
    ['DELETE /studenttags', (app: Express) => request(app).delete('/studenttags').send({})],
  ] as const)('%s', (_, send) => {
    it('returns 403 without authentication headers', async () => {
      await expectForbidden(send(app))
    })
  })
})
