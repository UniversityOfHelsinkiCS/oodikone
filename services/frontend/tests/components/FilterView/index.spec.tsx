import { test, expect } from '@playwright/experimental-ct-react'
import type { Page } from '@playwright/test'

import type { FormattedStudent } from '@oodikone/shared/types'
import { FilterViewWrapper } from './FilterViewWrapper'

const student = (
  studentNumber: string,
  gender_code: string,
  birthdate: string,
  hasPersonalIdentityCode: boolean
): FormattedStudent =>
  ({ studentNumber, gender_code, birthdate, hasPersonalIdentityCode }) as unknown as FormattedStudent

// Ages on 2026-06-15: 26, 31, 26, 36, 22 and 41
const students = [
  student('001', '2', '2000-01-01', true),
  student('002', '2', '1995-01-01', false),
  student('003', '1', '2000-01-01', true),
  student('004', '1', '1990-01-01', true),
  student('005', '3', '2004-01-01', false),
  student('006', '0', '1985-01-01', true),
]

const card = (page: Page, key: string) => page.locator(`[data-cy="${key}-filter-card"]`)
const shownStudents = (page: Page) => page.locator('[data-cy="filtered-student-numbers"] li')
const resetAll = (page: Page) => page.locator('[data-cy="reset-all-filters"]')

const openCard = (page: Page, key: string) =>
  page.locator(`[data-cy="${key}-header"]`).getByRole('button').first().click()

const selectGender = async (page: Page, option: string) => {
  await openCard(page, 'genderFilter')
  await card(page, 'genderFilter').getByRole('combobox').click()
  await page.getByRole('option', { name: option }).click()
  await page.keyboard.press('Escape')
}

const selectHetu = async (page: Page, option: string) => {
  await openCard(page, 'hetuFilter')
  await card(page, 'hetuFilter').getByRole('radio', { name: option }).check()
}

test.describe('FilterView', () => {
  test.beforeEach(async ({ page, router }) => {
    await page.clock.setSystemTime('2026-06-15')
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [] } } }))
  })

  test('shows every student when no filter is active', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await expect(page.getByText('Showing 6 out of 6 students')).toBeVisible()
    await expect(shownStudents(page)).toHaveCount(6)
    await expect(resetAll(page)).toBeDisabled()
    for (const key of ['genderFilter', 'ageFilter', 'hetuFilter']) {
      await expect(card(page, key)).toHaveAttribute('data-active', 'false')
    }
  })

  test('lists the filters alphabetically by title', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await expect(page.locator('[data-cy$="-header"]')).toHaveText(['Age', 'Gender', 'Personal identity code'])
  })

  test('counts the students of each option and filters by the selected one', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await openCard(page, 'genderFilter')
    await card(page, 'genderFilter').getByRole('combobox').click()
    await expect(page.getByRole('option')).toHaveText(['Female (2)', 'Male (2)', 'Other (1)', 'Unknown (1)'])
    await page.getByRole('option', { name: 'Female (2)' }).click()
    await page.keyboard.press('Escape')

    await expect(page.getByText('Showing 2 out of 6 students')).toBeVisible()
    await expect(shownStudents(page)).toHaveText(['001', '002'])
    await expect(card(page, 'genderFilter')).toHaveAttribute('data-active', 'true')
    await expect(resetAll(page)).toBeEnabled()
  })

  test('filters by an age range', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await openCard(page, 'ageFilter')
    await card(page, 'ageFilter').locator('[data-cy="FilterRangeStart"] input').fill('25')
    await card(page, 'ageFilter').locator('[data-cy="FilterRangeEnd"] input').fill('32')

    await expect(shownStudents(page)).toHaveText(['001', '002', '003'])
    await expect(card(page, 'ageFilter')).toHaveAttribute('data-active', 'true')
  })

  test('combines active filters', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await selectGender(page, 'Female (2)')
    await selectHetu(page, 'Has hetu')

    await expect(page.getByText('Showing 1 out of 6 students')).toBeVisible()
    await expect(shownStudents(page)).toHaveText(['001'])
  })

  test('clears a single filter and keeps the others', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await selectGender(page, 'Female (2)')
    await selectHetu(page, 'Has hetu')
    await page.locator('[data-cy="genderFilter-clear"]').click()

    await expect(card(page, 'genderFilter')).toHaveAttribute('data-active', 'false')
    await expect(shownStudents(page)).toHaveText(['001', '003', '004', '006'])
  })

  test('resets every filter', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await selectGender(page, 'Female (2)')
    await selectHetu(page, 'Has hetu')
    await resetAll(page).click()

    await expect(page.getByText('Showing 6 out of 6 students')).toBeVisible()
    await expect(resetAll(page)).toBeDisabled()
    await expect(card(page, 'genderFilter')).toHaveAttribute('data-active', 'false')
    await expect(card(page, 'hetuFilter')).toHaveAttribute('data-active', 'false')
  })

  test('shows the default radio option again after a reset', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await selectHetu(page, 'Has hetu')
    await resetAll(page).click()
    await expect(card(page, 'hetuFilter').getByRole('radio', { name: 'All' })).toBeChecked()

    await card(page, 'hetuFilter').getByRole('radio', { name: 'Has hetu' }).check()
    await expect(shownStudents(page)).toHaveText(['001', '003', '004', '006'])
  })

  test('shows the default radio option again after clearing the filter', async ({ mount, page }) => {
    await mount(<FilterViewWrapper students={students} />)

    await selectHetu(page, 'Does not have hetu')
    await page.locator('[data-cy="hetuFilter-clear"]').click()

    await expect(card(page, 'hetuFilter').getByRole('radio', { name: 'All' })).toBeChecked()
    await expect(shownStudents(page)).toHaveCount(6)
  })
})
