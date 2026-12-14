import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../utils'
import { basicRightsUserHeaders, expectForbidden, expectStatus, noRightsUserHeaders } from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor

describe('Study programme criteria access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe('GET /programme-criteria', () => {
    it('allows any logged-in user', async () => {
      await expectStatus(
        request(app).get(`/programme-criteria?programmeCode=${PROGRAMME_CODE}`).set(noRightsUserHeaders),
        200
      )
    })
  })

  const credits = { year1: '0', year2: '0', year3: '0', year4: '0', year5: '0', year6: '0' }

  describe.each([
    {
      name: 'POST /programme-criteria/courses',
      send: (code: string) =>
        request(app).post('/programme-criteria/courses').send({ code, courseGroupIds: [], year: 1 }),
    },
    {
      name: 'POST /programme-criteria/credits',
      send: (code: string) => request(app).post('/programme-criteria/credits').send({ code, credits }),
    },
  ])('$name', ({ send }) => {
    it('returns 403 for user with rights to a different programme', async () => {
      await expectForbidden(send(OTHER_PROGRAMME_CODE).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without programme rights', async () => {
      await expectForbidden(send(PROGRAMME_CODE).set(noRightsUserHeaders))
    })
  })
})

describe('Curriculum access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each([`/curriculum-options/${PROGRAMME_CODE}`, `/curriculum/${PROGRAMME_CODE}/hy-lv-76,hy-lv-74,hy-lv-75`])(
    'GET %s',
    path => {
      it('allows any logged-in user', async () => {
        await expectStatus(request(app).get(path).set(noRightsUserHeaders), 200)
      })
    }
  )
})
