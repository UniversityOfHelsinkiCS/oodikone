import { expect, type Page } from '@playwright/test'

export const students1 = ['433237', '457144', '458090', '465136']
export const students2 = ['474270', '479440', '470391', '474789']
export const nonExistentStudentNumbers = ['123', 'X', '-']

export const fillForm = async (page: Page, studentNumbers: string[], separator: string) => {
  // NOTE: This helper uses pressSequentially instead of the normal fill so that it can append to a textfield
  await page.getByTestId('student-number-input').getByRole('textbox').pressSequentially(studentNumbers.join(separator))
}

export const search = async (page: Page) => {
  await page.getByTestId('search-button').click()
}

export const searchFor = async (page: Page, studentNumbers: string[], separator: string) => {
  await fillForm(page, studentNumbers, separator)
  await search(page)
}

export const hasLanded = async (page: Page) => {
  await expect(page.getByText('Credit accumulation')).toBeVisible()
  await expect(page.getByText('Programme distribution')).toBeVisible()
  await expect(page.getByText('Courses of population')).toBeVisible()
  await expect(page.getByText('Students (4)')).toBeVisible()
}

export const containsAmountOfStudents = async (page: Page, amount = 0) => {
  await expect(page.getByText(`Credit accumulation (for ${amount} students)`)).toBeVisible()
  await expect(page.getByText(`Students (${amount})`)).toBeVisible()
}

export const containsSpecificStudents = async (page: Page, studentNumbers: string[]) => {
  const studentsTab = page.getByText(`Students (${studentNumbers.length})`)
  await studentsTab.click()
  await Promise.all(studentNumbers.map(async number => await expect(page.getByText(number)).toBeVisible()))
}

export const checkRightsNotification = async (page: Page, studentNumbers: string[]) => {
  const notification = page.getByTestId('rights-notification')
  await expect(notification).toContainText(
    'The following students information could not be displayed. This could be either because they do not exist, or you do not have the right to view their information.'
  )
  await Promise.all(studentNumbers.map(number => expect(notification.locator('li').getByText(number)).toBeVisible()))
}

export const fillName = async (page: Page) => {
  const name = `TEST-${Date.now()}`
  await expect(page.getByText('Insert a name for this custom population if you wish to save it')).toBeVisible()
  await page.getByTestId('custom-population-name-input').getByRole('textbox').fill(name)
  return name
}

export const selectSavedPopulation = async (page: Page, name: string) => {
  const searchInput = page.getByTestId('history-search').getByRole('combobox')
  await searchInput.fill(name)
  await searchInput.press('Enter')
}

export const save = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Save' }).click()
  // Wait for saved custom pop to be visible
  await page.getByTestId('history-search').click()
  await expect(page.getByText(name)).toBeVisible()
}

export const deleteAllSearches = async (page: Page) => {
  if (await page.getByTestId('history-search').isVisible()) {
    const searchInput = page.getByTestId('history-search')
    await searchInput.click()
    const options = page.getByRole('cell')

    while (await options.count()) {
      await options.first().click()
      await page.getByRole('button', { name: 'Delete' }).click()
      await searchInput.click()
    }
  }
}
