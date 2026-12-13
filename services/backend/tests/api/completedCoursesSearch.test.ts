import { Express } from 'express'
import request from 'supertest'
import { afterAll, assert, beforeAll, describe, it } from 'vitest'

import type {
  CompletedCoursesRes,
  SavedCompletedCoursesSearch,
} from '@oodikone/shared/routes/completedCoursesOfStudents'
import { initTests, ResponseWithBody } from '../utils'

const adminHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

const ownerHeaders = {
  'shib-session-id': 'test',
  uid: 'completed-courses-owner',
  hygroupcn: 'grp-oodikone-basic-users',
}

const otherUserHeaders = {
  'shib-session-id': 'test',
  uid: 'completed-courses-other',
  hygroupcn: 'grp-oodikone-basic-users',
}

describe('Completed courses search', { concurrent: false }, () => {
  let app: Express
  let searchId: string

  beforeAll(async () => {
    app = await initTests()
  })

  afterAll(async () => {
    if (searchId) {
      await request(app).delete(`/completedcoursessearch/searches/${searchId}`).set(ownerHeaders)
    }
  })

  it('searches with lists in the request body', async () => {
    const res = (await request(app)
      .post('/completedcoursessearch')
      .set(adminHeaders)
      .send({ courseCodes: ['TKT10001'], studentNumbers: ['433237'] })) as ResponseWithBody<CompletedCoursesRes>

    assert.strictEqual(res.status, 200)
    assert.isArray(res.body.students)
    assert.isArray(res.body.courses)
    assert.isArray(res.body.discardedStudentNumbers)
  })

  it('rejects a search when the lists are not arrays', async () => {
    const res = await request(app)
      .post('/completedcoursessearch')
      .set(adminHeaders)
      .send({ courseCodes: 'TKT10001', studentNumbers: [] })

    assert.strictEqual(res.status, 400)
  })

  it('saves a search with course codes and student numbers', async () => {
    const res = (await request(app)
      .post('/completedcoursessearch/searches')
      .set(ownerHeaders)
      .send({
        name: `TEST-completed-courses-${Date.now()}`,
        courseCodes: ['TKT10001', 'TKT10002'],
        studentNumbers: ['433237', '457144'],
      })) as ResponseWithBody<SavedCompletedCoursesSearch>

    assert.strictEqual(res.status, 201)
    assert.isString(res.body.id)
    assert.deepEqual(res.body.courseCodes, ['TKT10001', 'TKT10002'])
    assert.deepEqual(res.body.studentNumbers, ['433237', '457144'])
    searchId = res.body.id
  })

  it('returns the saved search to its creator', async () => {
    const res = (await request(app)
      .get(`/completedcoursessearch/searches/${searchId}`)
      .set(ownerHeaders)) as ResponseWithBody<SavedCompletedCoursesSearch>

    assert.strictEqual(res.status, 200)
    assert.deepEqual(res.body.studentNumbers, ['433237', '457144'])
  })

  it('returns the saved search to an admin', async () => {
    const res = (await request(app)
      .get(`/completedcoursessearch/searches/${searchId}`)
      .set(adminHeaders)) as ResponseWithBody<SavedCompletedCoursesSearch>

    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.id, searchId)
  })

  it('hides the saved search from other users', async () => {
    assert.match(searchId, /^\d+$/)
    const res = await request(app).get(`/completedcoursessearch/searches/${searchId}`).set(otherUserHeaders)

    assert.strictEqual(res.status, 404)
  })

  it('returns 404 for an invalid id', async () => {
    const res = await request(app).get('/completedcoursessearch/searches/not-a-number').set(ownerHeaders)

    assert.strictEqual(res.status, 404)
  })

  it('updates the student numbers of a saved search', async () => {
    const res = (await request(app)
      .put(`/completedcoursessearch/searches/${searchId}`)
      .set(ownerHeaders)
      .send({ courseCodes: ['TKT10001'], studentNumbers: ['458090'] })) as ResponseWithBody<SavedCompletedCoursesSearch>

    assert.strictEqual(res.status, 200)
    assert.deepEqual(res.body.studentNumbers, ['458090'])
  })

  it('does not let other users update or delete the saved search', async () => {
    assert.match(searchId, /^\d+$/)
    const updateRes = await request(app)
      .put(`/completedcoursessearch/searches/${searchId}`)
      .set(otherUserHeaders)
      .send({ courseCodes: [], studentNumbers: [] })
    const deleteRes = await request(app).delete(`/completedcoursessearch/searches/${searchId}`).set(otherUserHeaders)

    assert.strictEqual(updateRes.status, 404)
    assert.strictEqual(deleteRes.status, 404)
  })

  it('keeps the saved search unchanged after other users try to modify it', async () => {
    const res = (await request(app)
      .get(`/completedcoursessearch/searches/${searchId}`)
      .set(ownerHeaders)) as ResponseWithBody<SavedCompletedCoursesSearch>

    assert.strictEqual(res.status, 200)
    assert.deepEqual(res.body.courseCodes, ['TKT10001'])
    assert.deepEqual(res.body.studentNumbers, ['458090'])
  })
})
