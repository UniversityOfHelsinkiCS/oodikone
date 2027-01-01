import { Op } from 'sequelize'
import { assert, describe, it, vi } from 'vitest'

import { getCreditsForProvider } from '@/services/studyProgramme/creditGetters'

type CreditQuery = {
  where: {
    course_id: { [Op.in]: string[] }
    attainment_date: { [Op.gte]: Date; [Op.lt]: Date }
  }
}
type ProviderQuery = { where: { coursecode: { [Op.in]: string[] } } }

const OWN_ORGANIZATION = 'org-own'
const OTHER_ORGANIZATION = 'org-other'
const SINCE = new Date('2017-01-01')
const CHANGE_DATE = new Date('2023-08-01')
const NO_LIMITS = { from: null, to: null }

const createCredit = (id: string, courseId: string, attainmentDate: string) => ({
  id,
  course_id: courseId,
  course_code: courseId,
  course: { groupId: `group-${courseId}` },
  student_studentnumber: '010000001',
  attainment_date: new Date(attainmentDate),
  credits: 5,
  studyright_id: 'study-right',
  semestercode: 140,
})

const createProvider = (courseId: string, organizationId: string, shares: object[]) => ({
  coursecode: `group-${courseId}`,
  organizationcode: organizationId,
  shares,
})

const allCredits = [
  createCredit('before-2017', 'dated', '2016-12-31'),
  createCredit('before-change', 'dated', '2023-07-31'),
  createCredit('at-change', 'dated', '2023-08-01'),
  createCredit('after-change', 'dated', '2023-08-02'),
  createCredit('split', 'split', '2020-01-01'),
  createCredit('moved-before', 'moved', '2020-01-01'),
  createCredit('moved-after', 'moved', '2024-01-01'),
  createCredit('only-provider', 'outdated-share', '2024-01-01'),
  createCredit('overlapping', 'overlapping-shares', '2020-01-01'),
  createCredit('not-own', 'not-own', '2020-01-01'),
  createCredit('no-provider', 'no-provider', '2020-01-01'),
]

const allProviders = [
  createProvider('dated', OWN_ORGANIZATION, [{ share: 1, startDate: '2010-01-01' }]),
  createProvider('split', OTHER_ORGANIZATION, [{ share: 0.4, startDate: '2017-01-01' }]),
  createProvider('split', OWN_ORGANIZATION, [{ share: 0.6, startDate: '2017-01-01' }]),
  createProvider('moved', OWN_ORGANIZATION, [{ share: 1, startDate: '2017-01-01', endDate: '2023-01-01' }]),
  createProvider('moved', OTHER_ORGANIZATION, [{ share: 1, startDate: '2023-01-01' }]),
  createProvider('outdated-share', OWN_ORGANIZATION, [{ share: 0.5, startDate: '2017-01-01', endDate: '2023-01-01' }]),
  createProvider('overlapping-shares', OWN_ORGANIZATION, [
    { share: 1, startDate: '2015-01-01', endDate: '2025-01-01' },
    { share: 0.5, startDate: '2018-01-01' },
  ]),
  createProvider('not-own', OTHER_ORGANIZATION, [{ share: 1, startDate: '2017-01-01' }]),
]

vi.mock('@/models', () => ({
  CourseModel: {},
  OrganizationModel: {},
  CreditModel: {
    findAll: ({ where }: CreditQuery) =>
      Promise.resolve(
        allCredits.filter(
          ({ course_id, attainment_date }) =>
            where.course_id[Op.in].includes(course_id) &&
            attainment_date >= where.attainment_date[Op.gte] &&
            attainment_date < where.attainment_date[Op.lt]
        )
      ),
  },
  CourseProviderModel: {
    findAll: ({ where }: ProviderQuery) =>
      Promise.resolve(allProviders.filter(({ coursecode }) => where.coursecode[Op.in].includes(coursecode))),
  },
}))

const getCreditsById = async (
  courseId: string,
  validityPeriod: { from: Date | null; to: Date | null } = NO_LIMITS,
  since = SINCE
) => {
  const credits = await getCreditsForProvider([OWN_ORGANIZATION], [courseId], validityPeriod, since)
  return Object.fromEntries(credits.map(({ acualId, credits }) => [acualId, credits]))
}

describe('getCreditsForProvider', () => {
  describe('validity period', () => {
    it('should return all credits after the since date if the code has never changed', async () => {
      assert.deepEqual(await getCreditsById('dated'), { 'before-change': 5, 'at-change': 5, 'after-change': 5 })
    })

    it('should count a credit attained on the change date only for the new code', async () => {
      assert.deepEqual(await getCreditsById('dated', { from: null, to: CHANGE_DATE }), { 'before-change': 5 })
      assert.deepEqual(await getCreditsById('dated', { from: CHANGE_DATE, to: null }), {
        'at-change': 5,
        'after-change': 5,
      })
    })

    it('should not return credits before the since date even if the code is older', async () => {
      const credits = await getCreditsById('dated', { from: new Date('2015-08-01'), to: null })
      assert.notProperty(credits, 'before-2017')
    })
  })

  describe('shares', () => {
    it('should multiply the credits by the share of the provider', async () => {
      assert.deepEqual(await getCreditsById('split'), { split: 3 })
    })

    it('should not count credits attained after the course has moved to another provider', async () => {
      assert.deepEqual(await getCreditsById('moved'), { 'moved-before': 5, 'moved-after': 0 })
    })

    it('should count all credits without a matching share if there are no other providers', async () => {
      assert.deepEqual(await getCreditsById('outdated-share'), { 'only-provider': 5 })
    })

    it('should prefer the share that started last if an open-ended share overlaps with another', async () => {
      assert.deepEqual(await getCreditsById('overlapping-shares'), { overlapping: 2.5 })
    })

    it('should not count credits of a course provided only by others', async () => {
      assert.deepEqual(await getCreditsById('not-own'), { 'not-own': 0 })
    })

    it('should return no credits if the courses have no providers', async () => {
      assert.deepEqual(await getCreditsById('no-provider'), {})
    })
  })
})
