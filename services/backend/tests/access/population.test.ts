import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import type {
  CustomPopulationByStudentNumbersResBody,
  PopulationstatisticsResBody,
  PopulationstatisticsStudyprogrammesResBody,
  PopulationstatisticsNonDegreeEducationsResBody,
} from '@oodikone/shared/routes/populations'
import { rootOrgId } from '@/config'
import { getNonDegreeEducationsOfOrganization } from '@/services/faculty/faculty'
import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  noRightsUserHeaders,
} from './helpers'

const PROGRAMME_CODE = 'KH50_001' // Math-bachelor
const OTHER_PROGRAMME_CODE = 'KH50_005' // CSI-bachelor
const STUDENTS_IN_RIGHTS = ['433237', '457144'] // KH50_001, which the basic user has rights to
const PROGRAMMES_IN_RIGHTS = ['KH50_001', 'MH50_001']

type PopulationRequest = { name: string; send: (app: Express, programmeCode: string) => request.Test }

const programmePopulationRequests: PopulationRequest[] = [
  {
    name: 'GET /populationstatistics',
    send: (app, programmeCode) =>
      request(app).get(
        `/populationstatistics?programme=${programmeCode}&years=2021&years=2022&semesters=SPRING&semesters=FALL&studentStatuses=`
      ),
  },
  {
    name: 'POST /populationstatisticsbyprogrammecodes',
    send: (app, programmeCode) =>
      request(app)
        .post('/populationstatisticsbyprogrammecodes')
        .send({ programmes: [programmeCode], years: ['2021'] }),
  },
]

describe('Population access', () => {
  let app: Express

  beforeAll(async () => {
    app = await initTests()
  })

  describe.each(programmePopulationRequests)('$name', ({ send }) => {
    it('allows user with full access to student data', async () => {
      await expectStatus(send(app, PROGRAMME_CODE).set(adminRightsUserHeaders), 200)
    })

    it('returns students to user with rights to the programme', async () => {
      const res = await expectStatus(send(app, PROGRAMME_CODE).set(basicRightsUserHeaders), 200)
      assert.isNotEmpty((res.body as PopulationstatisticsResBody).students)
    })

    it('returns 403 for user with rights to a different programme', async () => {
      const res = await expectForbidden(send(app, OTHER_PROGRAMME_CODE).set(basicRightsUserHeaders))
      assert.deepStrictEqual(res.body, { error: 'Trying to request unauthorized students data' })
    })

    it('returns 403 for user without programme rights', async () => {
      const res = await expectForbidden(send(app, PROGRAMME_CODE).set(noRightsUserHeaders))
      assert.deepStrictEqual(res.body, { error: 'Trying to request unauthorized students data' })
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(send(app, PROGRAMME_CODE))
    })
  })

  describe('POST /populationstatisticsbystudentnumbers', () => {
    const search = async (headers: Record<string, string>) => {
      const res = await expectStatus(
        request(app)
          .post('/populationstatisticsbystudentnumbers')
          .send({ studentNumbers: STUDENTS_IN_RIGHTS })
          .set(headers),
        200
      )
      return res.body as CustomPopulationByStudentNumbersResBody
    }

    it('returns all students to user with full access to student data', async () => {
      const { students, discardedStudentNumbers } = await search(adminRightsUserHeaders)
      assert.strictEqual(students.length, STUDENTS_IN_RIGHTS.length)
      assert.isEmpty(discardedStudentNumbers)
    })

    it('returns students the user has rights to', async () => {
      const { students, discardedStudentNumbers } = await search(basicRightsUserHeaders)
      assert.strictEqual(students.length, STUDENTS_IN_RIGHTS.length)
      assert.isEmpty(discardedStudentNumbers)
    })

    it('discards students the user has no rights to', async () => {
      const { students, discardedStudentNumbers } = await search(noRightsUserHeaders)
      assert.isEmpty(students)
      assert.sameMembers(discardedStudentNumbers, STUDENTS_IN_RIGHTS)
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(
        request(app).post('/populationstatisticsbystudentnumbers').send({ studentNumbers: STUDENTS_IN_RIGHTS })
      )
    })
  })

  describe('GET /populationstatistics/studyprogrammes', () => {
    const getProgrammes = async (headers: Record<string, string>) => {
      const res = await expectStatus(request(app).get('/populationstatistics/studyprogrammes').set(headers), 200)
      const { allProgrammes, filteredProgrammes } = res.body as PopulationstatisticsStudyprogrammesResBody
      return { all: Object.keys(allProgrammes), filtered: Object.keys(filteredProgrammes) }
    }

    it('returns every programme to user with full access to student data', async () => {
      const { all, filtered } = await getProgrammes(adminRightsUserHeaders)
      assert.sameMembers(filtered, all)
    })

    it('returns only programmes the user has rights to', async () => {
      const { all, filtered } = await getProgrammes(basicRightsUserHeaders)
      assert.sameMembers(filtered, PROGRAMMES_IN_RIGHTS)
      assert.include(all, OTHER_PROGRAMME_CODE)
    })

    it('returns no programmes to user without programme rights', async () => {
      const { all, filtered } = await getProgrammes(noRightsUserHeaders)
      assert.isEmpty(filtered)
      assert.isNotEmpty(all)
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(request(app).get('/populationstatistics/studyprogrammes'))
    })
  })

  describe('GET /populationstatistics/nondegreeeducations', () => {
    const getNonDegreeEducationCodes = async (headers: Record<string, string>) => {
      const res = await expectStatus(request(app).get('/populationstatistics/nondegreeeducations').set(headers), 200)
      return Object.keys(res.body as PopulationstatisticsNonDegreeEducationsResBody)
    }

    it('returns every non-degree education to user with full access to student data', async () => {
      const codes = await getNonDegreeEducationCodes(adminRightsUserHeaders)
      const allNonDegreeEducations = await getNonDegreeEducationsOfOrganization(rootOrgId)
      assert.sameMembers(
        codes,
        allNonDegreeEducations.map(({ code }) => code)
      )
    })

    it('returns only non-degree educations the user has rights to', async () => {
      const codes = await getNonDegreeEducationCodes(basicRightsUserHeaders)
      assert.isEmpty(codes.filter(code => !PROGRAMMES_IN_RIGHTS.includes(code)))
    })

    it('returns no non-degree educations to user without programme rights', async () => {
      const codes = await getNonDegreeEducationCodes(noRightsUserHeaders)
      assert.isEmpty(codes)
    })

    it('returns 403 without authentication headers', async () => {
      await expectForbidden(request(app).get('/populationstatistics/nondegreeeducations'))
    })
  })
})
