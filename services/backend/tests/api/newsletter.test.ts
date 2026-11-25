import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests, ResponseWithBody } from '../utils'

type NewsletterResBody = { tex: string; files: Record<string, string> }

const adminHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  hygroupcn: 'grp-oodikone-users;grp-oodikone-basic-users;grp-toska',
  hypersonsisuid: 'hy-hlo-1441871',
}

void describe('Newsletter', () => {
  let app: Express
  beforeAll(async () => {
    app = await initTests()
  })

  it('should deny access from non-admin users', async () => {
    const res = await request(app)
      .get('/newsletter?programmes=KH50_005')
      .set('shib-session-id', 'test')
      .set('uid', 'newsletter-basic-user')
      .set('hygroupcn', 'grp-oodikone-basic-users')

    assert.strictEqual(res.status, 403)
  })

  it('should require programmes', async () => {
    const res = await request(app).get('/newsletter').set(adminHeaders)

    assert.strictEqual(res.status, 422)
  })

  it('should return LaTeX source and graphs of the programme', async () => {
    const res = (await request(app)
      .get('/newsletter?programmes=KH50_005')
      .set(adminHeaders)) as ResponseWithBody<NewsletterResBody>

    assert.strictEqual(res.status, 200)
    assert.include(res.body.tex, '\\begin{document}')
    assert.include(res.body.tex, '\\addcontentsline{toc}{chapter}{')
    assert.include(res.body.tex, 'KH50\\_005')
    assert.sameMembers(Object.keys(res.body.files), [
      'KH50_005-accepted-graduated.svg',
      'KH50_005-average-graduation.svg',
      'KH50_005-close-to-graduation.svg',
    ])
  }, 60_000)
})
