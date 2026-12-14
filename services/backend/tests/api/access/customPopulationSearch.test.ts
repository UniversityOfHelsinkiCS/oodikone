import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import type { CustomPopulationSearch } from '@oodikone/shared/models/kone'
import { initTests } from '../../utils'
import { basicRightsUserHeaders, expectStatus, noRightsUserHeaders } from './helpers'

const searchBody = { mode: 'studentNumbers', students: ['433237'], programmes: [], year: '' }

describe('Custom population search access', () => {
  let app: Express
  let search: CustomPopulationSearch

  const listSearchIds = async (headers: Record<string, string>) => {
    const res = await expectStatus(request(app).get('/custom-population-search').set(headers), 200)
    return (res.body as CustomPopulationSearch[]).map(({ id }) => id)
  }

  beforeAll(async () => {
    app = await initTests()
    const res = await expectStatus(
      request(app)
        .post('/custom-population-search')
        .send({ ...searchBody, name: `access-test-${Date.now()}` })
        .set(basicRightsUserHeaders),
      200
    )
    search = res.body as CustomPopulationSearch
  })

  afterAll(async () => {
    if (search) await request(app).delete(`/custom-population-search/${search.id}`).set(basicRightsUserHeaders)
  })

  it('lists the search to its owner', async () => {
    assert.include(await listSearchIds(basicRightsUserHeaders), search.id)
  })

  it('hides the search from other users', async () => {
    assert.notInclude(await listSearchIds(noRightsUserHeaders), search.id)
  })

  it('returns 404 when another user updates the search', async () => {
    await expectStatus(
      request(app)
        .put(`/custom-population-search/${search.id}`)
        .send({ ...searchBody, students: ['457144'] })
        .set(noRightsUserHeaders),
      404
    )
  })

  it('returns 404 when another user deletes the search', async () => {
    await expectStatus(request(app).delete(`/custom-population-search/${search.id}`).set(noRightsUserHeaders), 404)
    assert.include(await listSearchIds(basicRightsUserHeaders), search.id)
  })
})
