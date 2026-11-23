import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests } from '../utils'

void describe('Newsletter', () => {
  let app: Express
  beforeAll(async () => {
    app = await initTests()
  })

  it('should return ok response code', async () => {
    const res = await request(app)
      .get('/newsletter')
      .set('shib-session-id', 'test')
      .set('uid', 'mluukkai')
      .set('hygroupcn', 'grp-oodikone-basic-users')

    assert.strictEqual(res.status, 200)
  })

  it('should return correct LaTeX boilerplate', async () => {
    const res = await request(app)
      .get('/newsletter')
      .set('shib-session-id', 'test')
      .set('uid', 'mluukkai')
      .set('hygroupcn', 'grp-oodikone-basic-users')

    assert.include(res.body.content, '\\documentclass')
    assert.include(res.body.content, '\\begin{document}')
    assert.include(res.body.content, '\\end{document}')
    assert.strictEqual(res.status, 200)
  })
})
