import { expect, type Page } from '@playwright/test'

export const checkFilteredStudentCount = async (page: Page, count: number) => {
  await expect(page.getByText(`Students (${count})`)).toBeVisible()
}

export const selectDropdownOption = async (page: Page, selector: string, option: string | number) => {
  // Only open the filter card if it is closed
  const dropdown = page.getByTestId(`${selector}-selector`)
  if (!(await dropdown.isVisible())) {
    await page.getByTestId(`${selector}-header`).click()
    await expect(dropdown).toBeVisible()
  }

  await dropdown.click()

  const options = page.getByRole('listbox').getByRole('option')
  if (typeof option === 'number') await options.nth(option).click()
  else await options.filter({ hasText: option }).click()
  await page.keyboard.press('Escape') // Close the search box
}
