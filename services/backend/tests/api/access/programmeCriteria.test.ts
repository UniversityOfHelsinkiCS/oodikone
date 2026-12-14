import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../../utils'
import { basicRightsUserHeaders, expectStatus, noRightsUserHeaders } from './helpers'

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

  // FIXME: The criteria routes have no access checks, so any logged-in user can change any programme's criteria.
  // Bodies match the default criteria, so the writes these tests do while the bug exists change nothing visible.
  describe('POST /programme-criteria/courses', () => {
    it.fails('returns 403 for user without rights to the programme', async () => {
      await expectStatus(
        request(app)
          .post('/programme-criteria/courses')
          .send({ code: OTHER_PROGRAMME_CODE, courseGroupIds: [], year: 1 })
          .set(basicRightsUserHeaders),
        403
      )
    })
  })

  describe('POST /programme-criteria/credits', () => {
    it.fails('returns 403 for user without rights to the programme', async () => {
      const credits = { year1: '0', year2: '0', year3: '0', year4: '0', year5: '0', year6: '0' }
      await expectStatus(
        request(app)
          .post('/programme-criteria/credits')
          .send({ code: OTHER_PROGRAMME_CODE, credits })
          .set(basicRightsUserHeaders),
        403
      )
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
