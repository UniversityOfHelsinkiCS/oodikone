import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert, afterAll } from 'vitest'

import type { Newsletter } from '@oodikone/shared/models/kone'
import { initTests, ResponseWithBody } from '../utils'

const adminHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

describe('Newsletters', { concurrent: false }, () => {
  let app: Express
  let id: number

  beforeAll(async () => {
    app = await initTests()
  })

  // Remove all newsletters
  afterAll(async () => {
    const res = (await request(app).get('/newsletter').set(adminHeaders)) as ResponseWithBody<Newsletter[]>
    await Promise.all(
      res.body.map(async letter => await request(app).delete(`/newsletter/${letter.id}`).set(adminHeaders))
    )
  })

  it('should deny access from non-admin users', async () => {
    const res = await request(app)
      .get('/newsletter')
      .set('shib-session-id', 'test')
      .set('uid', 'newsletter-basic-user')
      .set('hygroupcn', 'grp-oodikone-basic-users')

    assert.strictEqual(res.status, 403)
  })

  it('should create a newsletter', async () => {
    const res = (await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ title: 'Matikka', programmeCodes: ['KH50_005'] })) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 201)
    assert.strictEqual(res.body.title, 'Matikka')
    id = res.body.id
  })

  it('should list newsletters', async () => {
    const res = (await request(app).get('/newsletter').set(adminHeaders)) as ResponseWithBody<Newsletter[]>

    assert.strictEqual(res.status, 200)
    assert.include(
      res.body.map(nl => nl.id),
      id
    )
  })

  it('should get a newsletter', async () => {
    const res = (await request(app).get(`/newsletter/${id}`).set(adminHeaders)) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 200)
    assert.deepEqual(res.body.programmeCodes, ['KH50_005'])
  })

  it('should return 404 for a missing newsletter', async () => {
    const res = await request(app).get('/newsletter/99999999999999999').set(adminHeaders)

    assert.strictEqual(res.status, 404)
  })

  it('should update a newsletter', async () => {
    const res = (await request(app)
      .put(`/newsletter/${id}`)
      .set(adminHeaders)
      .send({ title: 'New title', programmeCodes: ['KH50_005'] })) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.title, 'New title')
  })

  it('should return 404 when regenerating a missing newsletter', async () => {
    const res = await request(app).post('/newsletter/999999/regenerate').set(adminHeaders)
    assert.strictEqual(res.status, 404)
  })

  it('should regenerate a newsletter with a new generation time', async () => {
    const before = (await request(app).get(`/newsletter/${id}`).set(adminHeaders)) as ResponseWithBody<Newsletter>
    const res = (await request(app)
      .post(`/newsletter/${id}/regenerate`)
      .set(adminHeaders)) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 200)
    assert.strictEqual(res.body.title, before.body.title)
    assert.isAbove(new Date(res.body.generatedAt).getTime(), new Date(before.body.generatedAt).getTime())
  })

  it('should delete a newsletter', async () => {
    const res = await request(app).delete(`/newsletter/${id}`).set(adminHeaders)

    assert.strictEqual(res.status, 204)
  })
})

describe('POST /newsletter', { concurrent: false }, () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  it('should create a newsletter with a single programme', async () => {
    const res = (await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ title: 'CompSci', programmeCodes: ['KH50_005'] })) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 201)
    assert.strictEqual(res.body.title, 'CompSci')
    assert.deepEqual(res.body.programmeCodes, ['KH50_005'])
    assert.isNumber(res.body.id)
    assert.isDefined(res.body.generatedAt)
  })

  it('should create a newsletter with multiple programmes', async () => {
    const programmeCodes = ['KH50_005', 'MH50_009']
    const res = (await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ title: 'Ba+Ma CompSci', programmeCodes })) as ResponseWithBody<Newsletter>

    assert.strictEqual(res.status, 201)
    assert.sameMembers(res.body.programmeCodes, programmeCodes)
  })

  it('should return 400 for empty programme codes', async () => {
    const res = await request(app).post('/newsletter').set(adminHeaders).send({ title: 'Title', programmeCodes: [] })

    assert.strictEqual(res.status, 400)
  })

  it('should return 400 for missing programme codes', async () => {
    const res = await request(app).post('/newsletter').set(adminHeaders).send({ title: 'Title' })

    assert.strictEqual(res.status, 400)
  })

  it('should return 400 for an empty title', async () => {
    const res = await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ title: '', programmeCodes: ['KH50_005'] })

    assert.strictEqual(res.status, 400)
  })

  it('should return 400 for a missing title', async () => {
    const res = await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ programmeCodes: ['KH50_005'] })

    assert.strictEqual(res.status, 400)
  })

  it('should return 400 for an unknown programme code', async () => {
    const res = await request(app)
      .post('/newsletter')
      .set(adminHeaders)
      .send({ title: 'Random program', programmeCodes: ['KH99_999'] })

    assert.strictEqual(res.status, 400)
  })

  it('should deny access from non-admin users', async () => {
    const res = await request(app)
      .post('/newsletter')
      .set('shib-session-id', 'test')
      .set('uid', 'newsletter-basic-user')
      .set('hygroupcn', 'grp-oodikone-basic-users')
      .send({ title: 'Title', programmeCodes: ['KH50_005'] })

    assert.strictEqual(res.status, 403)
  })

  it('lists the degree programme codes of a faculty', async () => {
    const res = (await request(app).get('/newsletter/faculties/H50/programmes').set(adminHeaders)) as ResponseWithBody<
      string[]
    >
    assert.strictEqual(res.status, 200)
    assert.include(res.body, 'KH50_005')
  })

  it('returns 404 for an unknown faculty', async () => {
    const res = await request(app).get('/newsletter/faculties/NOPE/programmes').set(adminHeaders)
    assert.strictEqual(res.status, 404)
  })
})
