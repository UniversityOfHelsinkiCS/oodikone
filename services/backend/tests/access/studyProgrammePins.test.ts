import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import { initTests } from '../utils'
import { basicRightsUserHeaders, expectStatus, noRightsUserHeaders } from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor

type Pins = { userId: number; studyProgrammes: string[] } | null

describe('Study programme pin access', () => {
  let app: Express

  const getPinnedProgrammes = async (headers: Record<string, string>) => {
    const res = await expectStatus(request(app).get('/study-programme-pins').set(headers), 200)
    return (res.body as Pins)?.studyProgrammes ?? []
  }

  beforeAll(async () => {
    app = await initTests()
    await expectStatus(
      request(app).post('/study-programme-pins').send({ programmeCode: PROGRAMME_CODE }).set(basicRightsUserHeaders),
      201
    )
  })

  afterAll(async () => {
    await request(app)
      .delete('/study-programme-pins')
      .send({ programmeCode: PROGRAMME_CODE })
      .set(basicRightsUserHeaders)
  })

  it('returns the pin to its owner', async () => {
    assert.include(await getPinnedProgrammes(basicRightsUserHeaders), PROGRAMME_CODE)
  })

  it('hides the pin from other users', async () => {
    assert.notInclude(await getPinnedProgrammes(noRightsUserHeaders), PROGRAMME_CODE)
  })

  it('does not let other users remove the pin', async () => {
    await request(app).delete('/study-programme-pins').send({ programmeCode: PROGRAMME_CODE }).set(noRightsUserHeaders)
    assert.include(await getPinnedProgrammes(basicRightsUserHeaders), PROGRAMME_CODE)
  })
})
