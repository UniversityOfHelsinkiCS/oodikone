import { expect, Page } from '@playwright/test'

export const chooseSemester = async (page: Page, semester: string, fromOrTo: 'from' | 'to') => {
  await page.getByTestId(`semester-${fromOrTo}`).click()
  await page.getByTestId(`select-opt-${semester}`).click()
  // The dropdown unmounts its options on close, so wait for it to be gone before reading the table
  await expect(page.getByRole('listbox')).toHaveCount(0)
}

export const checkNumbers = async (page: Page, numbers: number[], numberOfColumns: number, mode: string) => {
  const totalRow = page.getByTestId(`ooditable-${mode}`).locator('table tbody tr').first()
  const cells = totalRow.locator('td')

  await expect(cells).toHaveCount(numberOfColumns)
  await expect(cells).toHaveText(['Total' + 'All courses total'].concat(numbers.map(number => String(number))))
}
