import { expect, test } from '@playwright/test'
import {
  studentSet1,
  coursesSet1,
  savedSearchUrl,
  openSearch,
  openCompletedCoursesModal,
  selectSavedSearch,
  deleteAllPreviousSearches,
  createSavedSearch,
  generateSearchName,
} from './helper'

test.describe('Search modal', () => {
  test.afterAll(async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await openSearch(page)
    await openCompletedCoursesModal(page)
    if (await page.getByTestId('history-search').getByRole('combobox').isVisible()) {
      await deleteAllPreviousSearches(page)
    }
    await context.close()
  })

  test('shows input instructions', async ({ page }) => {
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await expect(page.getByRole('dialog')).toContainText('Search completed courses of students')
    await expect(
      page.getByText('Insert one or more student numbers, separated by a space, a newline, a comma, or a semicolon.')
    ).toBeVisible()
    await expect(
      page.getByText('Insert one or more courses, separated by a space, a newline, a comma, or a semicolon.')
    ).toBeVisible()
    await expect(page.getByText('Insert name for this course list if you wish to save it')).toBeVisible()
  })

  test('shows notification and empty table for invalid input', async ({ page }) => {
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await page.getByTestId('student-no-input').getByRole('textbox').fill('1')
    await page.getByTestId('course-list-input').getByRole('textbox').fill('1')
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page.getByTestId('rights-notification')).toContainText(
      'The information for the following students could not be displayed'
    )
    await expect(page.getByTestId('rights-notification')).toContainText('1')
    const table = page.getByTestId('completed-courses-table-div')
    await expect(table).toContainText('Student number')
    await expect(table.getByText('1', { exact: true })).toHaveCount(0)
  })

  test.describe('After a valid search', () => {
    test.beforeEach(async ({ page }) => {
      await openSearch(page)
      await openCompletedCoursesModal(page)
      await page.getByTestId('student-no-input').getByRole('textbox').fill(studentSet1.join('\n'))
      await page.getByTestId('course-list-input').getByRole('textbox').fill(coursesSet1.join('\n'))
      await page.getByRole('button', { name: 'Search' }).click()
    })

    test('keeps the search lists out of the url', async ({ page }) => {
      await expect(page).toHaveURL(/\/completedcoursessearch$/)
    })

    test('prefills the modal with the current search', async ({ page }) => {
      await openCompletedCoursesModal(page)
      await expect(page.getByTestId('student-no-input').getByRole('textbox')).toHaveValue(studentSet1.join(', '))
      await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue(coursesSet1.join(', '))
    })

    test('finds correct students and courses', async ({ page }) => {
      const table = page.getByTestId('completed-courses-table-div')
      for (const studentNumber of studentSet1) await expect(table).toContainText(studentNumber)
      for (const courseCode of coursesSet1) await expect(table).toContainText(courseCode)
    })
  })
})

test.describe('Saved searches', () => {
  test.beforeEach(async ({ page }) => {
    await openSearch(page)
    await openCompletedCoursesModal(page)
    if (await page.getByTestId('history-search').getByRole('combobox').isVisible()) {
      await deleteAllPreviousSearches(page)
    } else {
      await expect(page.getByText('You have no previous searches.')).toBeVisible()
    }
  })

  test('saves a search', async ({ page }) => {
    const searchName = generateSearchName()
    const courses = ['CSM14204', 'TKT10004']
    await createSavedSearch(page, courses, searchName)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedSearch(page, searchName)
    await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue(courses.join(', '))
  })

  test('deletes a saved search', async ({ page }) => {
    const searchName = generateSearchName()
    await createSavedSearch(page, ['CSM14204', 'TKT10004'], searchName)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedSearch(page, searchName)
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('You have no previous searches.')).toBeVisible()
  })

  test('updates a saved search', async ({ page }) => {
    const searchName = generateSearchName()
    await createSavedSearch(page, ['CSM14204', 'TKT10004'], searchName)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedSearch(page, searchName)
    await page.getByTestId('course-list-input').getByRole('textbox').pressSequentially(',TKT10001')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(savedSearchUrl)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedSearch(page, searchName)
    await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue('CSM14204, TKT10004, TKT10001')
  })

  test('opens at its own url and survives reload', async ({ page }) => {
    const searchName = generateSearchName()
    await page.getByTestId('student-no-input').getByRole('textbox').fill(studentSet1.join('\n'))
    await page.getByTestId('course-list-input').getByRole('textbox').fill(coursesSet1.join('\n'))
    await page.getByTestId('search-name').getByRole('textbox').fill(searchName)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(savedSearchUrl)

    await page.reload()
    const table = page.getByTestId('completed-courses-table-div')
    for (const studentNumber of studentSet1) await expect(table).toContainText(studentNumber)
    for (const courseCode of coursesSet1) await expect(table).toContainText(courseCode)
  })

  test('stores student numbers', async ({ page }) => {
    const searchName = generateSearchName()
    await page.getByTestId('student-no-input').getByRole('textbox').fill(studentSet1.join('\n'))
    await page.getByTestId('course-list-input').getByRole('textbox').fill(coursesSet1.join('\n'))
    await page.getByTestId('search-name').getByRole('textbox').fill(searchName)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(savedSearchUrl)

    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedSearch(page, searchName)
    await expect(page.getByTestId('student-no-input').getByRole('textbox')).toHaveValue(studentSet1.join(', '))
  })
})
