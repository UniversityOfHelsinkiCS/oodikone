import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, afterAll, assert } from 'vitest'

import { initTests } from '../utils'
import { adminRightsUserHeaders, basicRightsUserHeaders, expectStatus, noRightsUserHeaders } from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor

type Pins = { userId: number; studyProgrammes: string[] } | null

describe('Study programme pin access', { concurrent: false }, () => {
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

  it('lets user without programme rights pin a programme', async () => {
    await expectStatus(
      request(app).post('/study-programme-pins').send({ programmeCode: OTHER_PROGRAMME_CODE }).set(noRightsUserHeaders),
      201
    )
    try {
      assert.include(await getPinnedProgrammes(noRightsUserHeaders), OTHER_PROGRAMME_CODE)
    } finally {
      await expectStatus(
        request(app)
          .delete('/study-programme-pins')
          .send({ programmeCode: OTHER_PROGRAMME_CODE })
          .set(noRightsUserHeaders),
        204
      )
    }
  })

  it.each([
    ['admin', adminRightsUserHeaders],
    ['other users', noRightsUserHeaders],
  ])('hides the pin from %s', async (_, headers) => {
    assert.notInclude(await getPinnedProgrammes(headers), PROGRAMME_CODE)
  })

  it.each([
    ['admin', adminRightsUserHeaders],
    ['other users', noRightsUserHeaders],
  ])('does not let %s remove the pin', async (_, headers) => {
    await request(app).delete('/study-programme-pins').send({ programmeCode: PROGRAMME_CODE }).set(headers)
    assert.include(await getPinnedProgrammes(basicRightsUserHeaders), PROGRAMME_CODE)
  })
})
