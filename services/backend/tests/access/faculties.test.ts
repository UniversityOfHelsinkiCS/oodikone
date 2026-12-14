import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, assert } from 'vitest'

import { initTests } from '../utils'
import {
  adminRightsUserHeaders,
  basicRightsUserHeaders,
  expectForbidden,
  expectStatus,
  expectSuccess,
  noRightsUserHeaders,
  REFRESH_TIMEOUT,
} from './helpers'

const FACULTY_CODE = 'H50' // Faculty of Science

const statsPaths = [
  'basicstats?year_type=ACADEMIC_YEAR&programme_filter=NEW_DEGREE_PROGRAMMES&special_groups=SPECIAL_EXCLUDED',
  'thesisstats?year_type=ACADEMIC_YEAR&programme_filter=NEW_DEGREE_PROGRAMMES&special_groups=SPECIAL_EXCLUDED',
  'creditstats?year_type=ACADEMIC_YEAR',
  'graduationtimes?programme_filter=NEW_DEGREE_PROGRAMMES',
  'progressstats?special_groups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED',
  'studentstats?special_groups=SPECIAL_EXCLUDED&graduated=GRADUATED_INCLUDED',
]

const updatePaths = ['update_basicview?stats_type=CREDITS', 'update_progressview']

describe('Faculty access', () => {
  let app: Express
  let facultyId: string

  beforeAll(async () => {
    app = await initTests()
    const res = await expectStatus(request(app).get('/faculties').set(adminRightsUserHeaders), 200)
    const faculty = (res.body as { id: string; code: string }[]).find(({ code }) => code === FACULTY_CODE)
    assert.isDefined(faculty, `Faculty ${FACULTY_CODE} missing from test data`)
    facultyId = faculty.id
  })

  describe('GET /faculties', () => {
    it('lists faculties to any logged-in user', async () => {
      await expectStatus(request(app).get('/faculties').set(noRightsUserHeaders), 200)
    })
  })

  describe.each(statsPaths)('GET /faculties/:id/%s', path => {
    it('allows admin', async () => {
      await expectSuccess(request(app).get(`/faculties/${facultyId}/${path}`).set(adminRightsUserHeaders))
    })

    it('allows user with facultyStatistics role', async () => {
      await expectSuccess(request(app).get(`/faculties/${facultyId}/${path}`).set(basicRightsUserHeaders))
    })

    // TODO: access_rights.md grants Faculties to fullSisuAccess but backend requires facultyStatistics, and we have
    // no user with fullSisuAccess without admin
    it.todo('allows user with full access to student data')

    it('returns 403 for user without facultyStatistics role', async () => {
      await expectForbidden(request(app).get(`/faculties/${facultyId}/${path}`).set(noRightsUserHeaders))
    })
  })

  describe.each(updatePaths)('GET /faculties/:id/%s', path => {
    it(
      'allows admin',
      async () => {
        await expectSuccess(request(app).get(`/faculties/${facultyId}/${path}`).set(adminRightsUserHeaders))
      },
      REFRESH_TIMEOUT
    )

    it('returns 403 for user with facultyStatistics role', async () => {
      await expectForbidden(request(app).get(`/faculties/${facultyId}/${path}`).set(basicRightsUserHeaders))
    })

    it('returns 403 for user without any roles', async () => {
      await expectForbidden(request(app).get(`/faculties/${facultyId}/${path}`).set(noRightsUserHeaders))
    })
  })
})
