import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll } from 'vitest'

import { initTests } from '../../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
  REFRESH_TIMEOUT,
} from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor

const statsEndpointsWithCombinedProgramme = [
  { endpoint: 'basicstats', query: 'yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED' },
  { endpoint: 'graduationstats', query: 'yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED' },
  { endpoint: 'coursestats', query: 'yearType=ACADEMIC_YEAR' },
  { endpoint: 'studytrackstats', query: 'specialGroups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED' },
]

const statsEndpoints = [{ endpoint: 'colorizedtablecoursestats' }, { endpoint: 'studytracks' }]

const updateEndpoints = [{ endpoint: 'update_basicview' }, { endpoint: 'update_studytrackview' }]

describe('Study programme access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe('GET /studyprogrammes/creditstats', () => {
    it('allows user with full access to student data', async () => {
      await expectSuccess(
        request(app).get(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`).set(adminRightsUserHeaders)
      )
    })

    it('allows user with rights to all requested programmes', async () => {
      await expectSuccess(
        request(app).get(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`).set(basicRightsUserHeaders)
      )
    })

    it('returns 403 for user with rights to only some of the requested programmes', async () => {
      await expectStatus(
        request(app)
          .get(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}&codes=${OTHER_PROGRAMME_CODE}`)
          .set(basicRightsUserHeaders),
        403
      )
    })

    it('returns 403 for user without programme rights', async () => {
      await expectStatus(
        request(app).get(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`).set(noRightsUserHeaders),
        403
      )
    })
  })

  describe.each(statsEndpointsWithCombinedProgramme)('GET /studyprogrammes/:id/$endpoint', ({ endpoint, query }) => {
    const path = `/studyprogrammes/${PROGRAMME_CODE}/${endpoint}?${query}`

    it('allows user with full access to student data', async () => {
      await expectSuccess(request(app).get(path).set(adminRightsUserHeaders))
    })

    it('allows user with rights to the programme', async () => {
      await expectSuccess(request(app).get(path).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(request(app).get(path).set(noRightsUserHeaders), 403)
    })

    it('returns 403 for user without rights to the combined programme', async () => {
      await expectStatus(
        request(app).get(`${path}&combinedProgramme=${OTHER_PROGRAMME_CODE}`).set(basicRightsUserHeaders),
        403
      )
    })
  })

  describe.each(statsEndpoints)('GET /studyprogrammes/:id/$endpoint', ({ endpoint }) => {
    const path = `/studyprogrammes/${PROGRAMME_CODE}/${endpoint}`

    it('allows user with full access to student data', async () => {
      await expectSuccess(request(app).get(path).set(adminRightsUserHeaders))
    })

    it('allows user with rights to the programme', async () => {
      await expectSuccess(request(app).get(path).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(request(app).get(path).set(noRightsUserHeaders), 403)
    })
  })

  describe.each(updateEndpoints)('GET /studyprogrammes/:id/$endpoint', ({ endpoint }) => {
    const path = `/studyprogrammes/${PROGRAMME_CODE}/${endpoint}`

    it(
      'allows admin',
      async () => {
        await expectSuccess(request(app).get(path).set(adminRightsUserHeaders))
      },
      REFRESH_TIMEOUT
    )

    // TODO: We have no user with fullSisuAccess without admin
    it.todo('returns 403 for user with full access to student data')

    it('returns 403 for user with rights to the programme', async () => {
      await expectStatus(request(app).get(path).set(basicRightsUserHeaders), 403)
    })

    it('returns 403 for user without rights to the programme', async () => {
      await expectStatus(request(app).get(path).set(noRightsUserHeaders), 403)
    })
  })
})
