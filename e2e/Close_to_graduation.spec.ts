import { expect, Page } from '@playwright/test'
import { init } from './support/commands'
import { test } from './support/fixtures'

const table = (page: Page) => page.locator('[data-cy="close-to-graduation-table"]')
const summary = (page: Page) => page.locator('[data-cy="close-to-graduation-filter-summary"]')

const selectOption = async (page: Page, filterKey: string, code: string) => {
  await page.locator(`[data-cy="${filterKey}-selector"] input`).click()
  await page.locator(`[data-cy="${filterKey}-popper"]`).getByRole('option', { name: code }).click()
}

const expectShownStudents = async (page: Page, studentNumbers: string[], total: number) => {
  await expect(summary(page)).toContainText(`Showing ${studentNumbers.length} of ${total} students`)
  const rows = table(page).locator('tbody tr')
  await expect(rows).toHaveCount(studentNumbers.length)
  for (const studentNumber of studentNumbers) {
    await expect(rows.filter({ hasText: studentNumber })).toHaveCount(1)
  }
}

test.describe('Students close to graduation', () => {
  test(
    'can narrow down master students of a programme and export their contact information',
    { tag: '@requires-ci' },
    async ({ page }) => {
      await init(page, '/close-to-graduation', 'admin')
      await expect(page.getByRole('heading', { name: 'Students close to graduation' })).toBeVisible()

      await page.getByRole('tab', { name: "Master's and licentiate's programmes" }).click()
      await expect(summary(page)).toContainText('Showing 4 of 4 students')
      await expect(table(page).locator('tbody tr')).toHaveCount(4)

      await selectOption(page, 'faculty', 'H30')
      await expectShownStudents(page, ['0015188467', '0010549315'], 4)

      await selectOption(page, 'programme', 'MH30_003')
      await expectShownStudents(page, ['0010549315'], 4)

      await expect(table(page).getByRole('columnheader', { name: 'Email', exact: true })).toHaveCount(0)
      await page.getByLabel('Show contact information').check()
      await expect(table(page).getByRole('columnheader', { name: 'Email', exact: true })).toBeVisible()

      await page.getByRole('button', { name: 'Export to Excel' }).click()
      await expect(page.getByRole('dialog')).toContainText('Exporting 1 rows')
    }
  )

  test('shared link opens the filtered view, and filters can be cleared', { tag: '@requires-ci' }, async ({ page }) => {
    await init(page, '/close-to-graduation?programme=MH40_012&studytrack=ALKU-P', 'admin')

    await expect(page.getByRole('tab', { name: "Master's and licentiate's programmes" })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expectShownStudents(page, ['0015188467'], 4)

    await page.locator('[data-cy="thesisCompleted-toggle"]').getByRole('button', { name: 'No', exact: true }).click()
    await expect(page.getByText('No students matching the current filters, or missing access rights.')).toBeVisible()

    await page.locator('[data-cy="clear-filters"]').click()
    await expect(summary(page)).toContainText('Showing 4 of 4 students')
  })
})
