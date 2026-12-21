import { Express } from 'express'
import request from 'supertest'
import { describe, it, beforeAll, expect } from 'vitest'

import { adminRightsUserHeaders, expectSuccess } from '../../access/helpers'
import { initTests } from '../../utils'

const PERCENTAGE_OR_NA = /^(\d+(\.\d)? %|NA)$/

describe('Faculty student stats', () => {
  let app: Express
  let facultyId: string

  beforeAll(async () => {
    app = await initTests()
    const res = await request(app).get('/faculties').set(adminRightsUserHeaders)
    facultyId = res.body.find(({ code }) => code === 'H50').id
    await expectSuccess(request(app).get(`/faculties/${facultyId}/update_progressview`).set(adminRightsUserHeaders))
  })

  it('includes a percentage for each column except the total', async () => {
    const res = await expectSuccess(
      request(app)
        .get(`/faculties/${facultyId}/studentstats?special_groups=SPECIAL_INCLUDED`)
        .set(adminRightsUserHeaders)
    )
    const { facultyTableStats, titles } = res.body
    const rows: (number | string)[][] = Object.values(facultyTableStats)

    expect(rows).not.toHaveLength(0)
    for (const row of rows) {
      const percentages = row.filter(value => PERCENTAGE_OR_NA.test(String(value)))
      expect(percentages).toHaveLength(titles.length - 2)
    }
  })
})
