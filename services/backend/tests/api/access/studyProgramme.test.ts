import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests } from '../../utils'

const PROGRAMME_CODE = 'KH50_001'
const OTHER_PROGRAMME_CODE = 'KH50_005'

const noRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'no-rights-user',
  displayname: 'No Rights User',
  hygroupcn: 'grp-oodikone-basic-users',
}

const basicRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'basic',
  displayname: 'Basic User',
  hygroupcn: 'grp-oodikone-users',
}

const adminRightsUserHeaders = {
  'shib-session-id': 'test',
  uid: 'mluukkai',
  displayname: 'Matti Luukkainen',
  hygroupcn: 'grp-oodikone-users',
}

describe('Study programme access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  const expectUnauthorized = async (path: string, headers: Record<string, string>) => {
    const res = await request(app).get(path).set(headers)
    assert.strictEqual(res.status, 401, `Got ${res.status} when 401 was expected querying ${path}`)
  }

  const expectAccess = async (path: string, headers: Record<string, string>) => {
    const res = await request(app).get(path).set(headers)
    assert.isBelow(res.status, 400, `Got ${res.status} when 2xx or 3xx was expected querying ${path}`)
  }

  describe('GET /studyprogrammes/creditstats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`, adminRightsUserHeaders)
    })

    it('allows user with rights to all requested programmes', async () => {
      await expectAccess(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`, basicRightsUserHeaders)
    })

    it('returns 401 for user with rights to only some of the requested programmes', async () => {
      await expectUnauthorized(
        `/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}&codes=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })

    it('returns 401 for user without programme rights', async () => {
      await expectUnauthorized(`/studyprogrammes/creditstats?codes=${PROGRAMME_CODE}`, noRightsUserHeaders)
    })
  })

  describe('GET /studyprogrammes/:id/basicstats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/basicstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        adminRightsUserHeaders
      )
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/basicstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        basicRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/basicstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        noRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/basicstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED&combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })

  describe('GET /studyprogrammes/:id/graduationstats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/graduationstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        adminRightsUserHeaders
      )
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/graduationstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        basicRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/graduationstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED`,
        noRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/graduationstats?yearType=ACADEMIC_YEAR&specialGroups=SPECIAL_EXCLUDED&combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })

  describe('GET /studyprogrammes/:id/coursestats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/coursestats?yearType=ACADEMIC_YEAR`,
        adminRightsUserHeaders
      )
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/coursestats?yearType=ACADEMIC_YEAR`,
        basicRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/coursestats?yearType=ACADEMIC_YEAR`,
        noRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/coursestats?yearType=ACADEMIC_YEAR&combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })

  describe('GET /studyprogrammes/:id/studytrackstats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/studytrackstats?specialGroups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED`,
        adminRightsUserHeaders
      )
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(
        `/studyprogrammes/${PROGRAMME_CODE}/studytrackstats?specialGroups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED`,
        basicRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/studytrackstats?specialGroups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED`,
        noRightsUserHeaders
      )
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/studytrackstats?specialGroups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED&combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })

  describe('GET /studyprogrammes/:id/colorizedtablecoursestats', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/colorizedtablecoursestats`, adminRightsUserHeaders)
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/colorizedtablecoursestats`, basicRightsUserHeaders)
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/colorizedtablecoursestats`, noRightsUserHeaders)
    })
  })

  describe('GET /studyprogrammes/:id/studytracks', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/studytracks`, adminRightsUserHeaders)
    })

    it('allows user with rights to the programme', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/studytracks`, basicRightsUserHeaders)
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/studytracks`, noRightsUserHeaders)
    })
  })

  describe('GET /studyprogrammes/:id/update_basicview', () => {
    it('allows user with admin rights', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/update_basicview`, adminRightsUserHeaders)
    })

    // TODO: We have no user with fullSisuAccess without admin
    it.todo('returns 401 for user with full access to student data')

    it('returns 401 for user with rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/update_basicview`, basicRightsUserHeaders)
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/update_basicview`, noRightsUserHeaders)
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/update_basicview?combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })

  describe('GET /studyprogrammes/:id/update_studytrackview', () => {
    it('allows user with full access to student data', async () => {
      await expectAccess(`/studyprogrammes/${PROGRAMME_CODE}/update_studytrackview`, adminRightsUserHeaders)
    })

    it('returns 401 for user with rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/update_studytrackview`, basicRightsUserHeaders)
    })

    it('returns 401 for user without rights to the programme', async () => {
      await expectUnauthorized(`/studyprogrammes/${PROGRAMME_CODE}/update_studytrackview`, noRightsUserHeaders)
    })

    it('returns 401 for user without rights to the combined programme', async () => {
      await expectUnauthorized(
        `/studyprogrammes/${PROGRAMME_CODE}/update_studytrackview?combinedProgramme=${OTHER_PROGRAMME_CODE}`,
        basicRightsUserHeaders
      )
    })
  })
})
