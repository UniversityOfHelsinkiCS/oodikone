import { type Page } from '@playwright/test'
import { init, type UserId } from '../support/commands'

export const studyGuidanceGroups = [
  {
    id: 'sgg-cypress-1',
    name: { fi: 'MAT kandit 2020' },
    members: [{ personStudentNumber: '433237' }, { personStudentNumber: '457144' }, { personStudentNumber: '458090' }],
    tags: { studyProgramme: 'KH50_001', year: '2020' },
  },
  {
    id: 'sgg-cypress-2',
    name: { fi: 'Oma ohjausryhmä' },
    members: [{ personStudentNumber: '474270' }, { personStudentNumber: '479440' }],
    tags: { studyProgramme: null, year: null },
  },
]

export const initWithGroups = async (page: Page, path: string, userId: UserId = 'onlystudyguidancegroups') => {
  await init(page, path, userId)
  await page.route('**/api/studyguidancegroups', async route => await route.fulfill({ json: studyGuidanceGroups }))
  await page.reload()
}
