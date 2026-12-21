import type { Page } from 'playwright/test'
import { test, expect } from '../../../fixtures'

import type { FormattedStudent } from '@oodikone/shared/types'
import { AgeStatsWrapper } from './AgeStatsWrapper'

const programme = 'KH50_001'

const student = (birthdate: string, programmeCode: string, startDate: string): FormattedStudent =>
  ({
    birthdate,
    studyRights: [{ studyRightElements: [{ code: programmeCode, startDate }] }],
  }) as unknown as FormattedStudent

// Current ages on 2026-06-15 are 19.5, 21.5, 22.5, 24.5 and 31.5
const students = [
  student('2006-12-15', programme, '2025-12-15'),
  student('2004-12-15', programme, '2023-12-15'),
  student('2003-12-15', programme, '2022-12-15'),
  student('2001-12-15', programme, '2022-12-15'),
  student('1994-12-15', 'KH10_001', '2014-12-15'),
]

const rows = (page: Page) => page.getByTestId('age-distribution-table').locator('tbody tr')
const groupedRows = ['30–34120.0%', '20–24360.0%', '< 20120.0%']

test.beforeEach(async ({ page }) => {
  await page.clock.setSystemTime('2026-06-15')
})

test.describe('AgeStats for a user with full rights', () => {
  test.use({ user: { roles: ['admin'] } })

  test('shows the current average age and the average age at studies start', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await expect(page.getByText('Current average age: 23.9')).toBeVisible()
    await expect(page.getByText('Average age at studies start: 19.5')).toBeVisible()
    await expect(page.getByTestId('age-distribution-table').locator('thead')).toContainText('(n = 5)')
  })

  test('groups ages into five-year groups', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await expect(rows(page)).toHaveText(groupedRows)
  })

  test('expands a group into single ages', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await rows(page).filter({ hasText: '20–24' }).click()
    await expect(rows(page)).toHaveText([
      '30–34120.0%',
      '20–24360.0%',
      '24120.0%',
      '22120.0%',
      '21120.0%',
      '< 20120.0%',
    ])

    await rows(page).filter({ hasText: '20–24' }).click()
    await expect(rows(page)).toHaveText(groupedRows)
  })

  test('shows single ages when grouping is turned off', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await page.getByLabel('Group ages').click()
    await expect(rows(page)).toHaveText(['31120.0%', '24120.0%', '22120.0%', '21120.0%', '19120.0%'])
  })
})

test.describe('AgeStats for a user with limited programme rights only', () => {
  test.use({ user: { roles: [], programmeRights: [{ code: programme, limited: true }] } })

  test('cannot ungroup or expand ages', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await expect(rows(page)).toHaveText(groupedRows)
    await expect(page.getByLabel('Group ages')).toHaveCount(0)

    await rows(page).filter({ hasText: '20–24' }).click()
    await expect(rows(page)).toHaveText(groupedRows)
  })
})

test.describe('AgeStats for a user with full programme rights', () => {
  test.use({ user: { roles: [], programmeRights: [{ code: programme, limited: false }] } })

  test('can ungroup ages', async ({ mount, page }) => {
    await mount(<AgeStatsWrapper programme={programme} students={students} />)

    await expect(page.getByLabel('Group ages')).toBeVisible()
  })
})
