import { expect, Page } from '@playwright/test'

export const table = (page: Page) => page.locator('[data-cy="close-to-graduation-table"]')
export const summary = (page: Page) => page.locator('[data-cy="close-to-graduation-filter-summary"]')

export const selectOption = async (page: Page, filterKey: string, code: string) => {
  await page.locator(`[data-cy="${filterKey}-selector"] input`).click()
  await page.locator(`[data-cy="${filterKey}-popper"]`).getByRole('option', { name: code }).click()
}

export const expectShownStudents = async (page: Page, studentNumbers: string[], total: number) => {
  await expect(summary(page)).toContainText(`Showing ${studentNumbers.length} of ${total} students`)
  const rows = table(page).locator('tbody tr')
  await expect(rows).toHaveCount(studentNumbers.length)
  for (const studentNumber of studentNumbers) {
    await expect(rows.filter({ hasText: studentNumber })).toHaveCount(1)
  }
}
