import { Op } from 'sequelize'
import { assert, describe, it, vi } from 'vitest'

import { getOrganizationIds } from '@/services/providers'

const changeDate = new Date('2023-08-01')

const programmeModules = [
  { code: 'KH50_001', group_id: 'group-unchanged', valid_from: new Date('2017-08-01') },
  { code: 'KH50_001', group_id: 'group-unchanged', valid_from: new Date('2020-08-01') },
  { code: 'KH50_005', group_id: 'group-changed', valid_from: new Date('2017-08-01') },
  { code: 'KH50_006', group_id: 'group-changed', valid_from: changeDate },
  { code: 'DP010', group_id: 'group-doctoral', valid_from: new Date('2017-08-01') },
]

const organizations = [
  { id: 'org-unchanged', code: '500-K001' },
  { id: 'org-changed', code: '500-K006' },
  { id: 'org-doctoral', code: 'DS010' },
  { id: 'org-faculty', code: 'H50' },
  { id: 'org-vaasa', code: '200-K0012' },
]

vi.mock('@/models', () => ({
  CourseModel: {},
  ProgrammeModuleModel: {
    findOne: ({ where }: { where: { code: string } }) =>
      Promise.resolve(programmeModules.find(({ code }) => code === where.code) ?? null),
    findAll: ({ where }: { where: { group_id: string } }) =>
      Promise.resolve(programmeModules.filter(({ group_id }) => group_id === where.group_id)),
  },
  OrganizationModel: {
    findAll: ({ where }: { where: { code: { [Op.in]: string[] } } }) =>
      Promise.resolve(organizations.filter(({ code }) => where.code[Op.in].includes(code))),
  },
}))

const noLimits = { from: null, to: null }

describe('getOrganizationIds', () => {
  it('should find the organization of a programme with multiple versions without limiting the period', async () => {
    assert.deepEqual(await getOrganizationIds('KH50_001'), {
      organizationIds: ['org-unchanged'],
      validityPeriod: noLimits,
    })
  })

  it('should find the same organization with both the old and the new code but split the period', async () => {
    assert.deepEqual(await getOrganizationIds('KH50_005'), {
      organizationIds: ['org-changed'],
      validityPeriod: { from: null, to: changeDate },
    })
    assert.deepEqual(await getOrganizationIds('KH50_006'), {
      organizationIds: ['org-changed'],
      validityPeriod: { from: changeDate, to: null },
    })
  })

  it('should find the organization of a doctoral programme', async () => {
    assert.deepEqual(await getOrganizationIds('DP010'), {
      organizationIds: ['org-doctoral'],
      validityPeriod: noLimits,
    })
  })

  it.each([
    ['H50', 'org-faculty'],
    ['200-K0012', 'org-vaasa'],
  ])('should find the organization of %s that is not a programme', async (code, organizationId) => {
    assert.deepEqual(await getOrganizationIds(code), { organizationIds: [organizationId], validityPeriod: noLimits })
  })

  it('should not find organizations for an unknown code', async () => {
    assert.deepEqual(await getOrganizationIds('UNKNOWN'), { organizationIds: [], validityPeriod: noLimits })
  })
})
