import { expect, type Page } from '@playwright/test'
import { init } from '../support/commands'

export const studentSet1 = ['433237', '457144', '458090', '474270', '479440']
export const coursesSet1 = ['TKT10001', 'TKT10002', 'TKT10003', 'TKT10004']
export const savedSearchUrl = /\/completedcoursessearch\/\d+$/

export const hasLanded = async (page: Page) => {
  await expect(page.getByRole('button', { name: 'Search completed courses of students' })).toBeVisible()
  await expect(
    page.getByText(
      'Search by a list of student and course numbers to see whether students have completed certain courses yet'
    )
  ).toBeVisible()
}

export const openSearch = async (page: Page) => {
  await init(page, '/completedcoursessearch')
  await hasLanded(page)
}

export const openCompletedCoursesModal = async (page: Page) => {
  await page.getByRole('button', { name: 'Search completed courses of students' }).click()
}

export const selectSavedCourselist = async (page: Page, name: string) => {
  const searchInput = page.getByTestId('history-search').getByRole('combobox')
  await searchInput.fill(name)
  await page.getByRole('option', { name }).click()
}

export const deleteAllPreviousSearches = async (page: Page) => {
  const historySearch = page.getByTestId('history-search').getByRole('combobox')

  while (await historySearch.isVisible()) {
    await historySearch.click()
    const options = page.getByRole('option')
    if ((await options.count()) === 0) break
    await options.first().click()
    const deletedName = await historySearch.inputValue()
    await page.getByRole('button', { name: 'Delete' }).click()
    // The selection clears only after the refetched list renders, unlike the Delete button
    await expect(historySearch.and(page.locator(`[value="${deletedName}"]`))).toHaveCount(0)
  }
  await expect(page.getByText('You have no previous searches.')).toBeVisible()
}

export const createCourseList = async (page: Page, courseCodes: string[], courseListName: string) => {
  await openSearch(page)
  await openCompletedCoursesModal(page)
  await page.getByTestId('course-list-input').getByRole('textbox').fill(courseCodes.join('\n'))
  await page.getByTestId('search-name').getByRole('textbox').fill(courseListName)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(savedSearchUrl)
}

export const generateCourseListName = () => `TEST-course-list-${Date.now()}`
