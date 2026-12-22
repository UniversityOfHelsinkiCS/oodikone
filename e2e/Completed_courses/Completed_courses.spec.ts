import { expect, test } from '@playwright/test'
import {
  studentSet1,
  coursesSet1,
  savedSearchUrl,
  openSearch,
  openCompletedCoursesModal,
  selectSavedCourselist,
  deleteAllPreviousSearches,
  createCourseList,
  generateCourseListName,
} from './helper'

test.describe('When search modal is opened', () => {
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

  test('Modal opens correctly', async ({ page }) => {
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

  test('Returns empty table and notification for invalid input', async ({ page }) => {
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

  test.describe('When a search with correct data is executed', () => {
    test.beforeEach(async ({ page }) => {
      await openSearch(page)
      await openCompletedCoursesModal(page)
      await page.getByTestId('student-no-input').getByRole('textbox').fill(studentSet1.join('\n'))
      await page.getByTestId('course-list-input').getByRole('textbox').fill(coursesSet1.join('\n'))
      await page.getByRole('button', { name: 'Search' }).click()
    })

    test('Keeps the search lists out of the url', async ({ page }) => {
      await expect(page).toHaveURL(/\/completedcoursessearch$/)
    })

    test('Modal is prefilled with the current search', async ({ page }) => {
      await openCompletedCoursesModal(page)
      await expect(page.getByTestId('student-no-input').getByRole('textbox')).toHaveValue(studentSet1.join(', '))
      await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue(coursesSet1.join(', '))
    })

    test('Finds correct students and courses', async ({ page }) => {
      const table = page.getByTestId('completed-courses-table-div')
      for (const studentNumber of studentSet1) await expect(table).toContainText(studentNumber)
      for (const courseCode of coursesSet1) await expect(table).toContainText(courseCode)
    })
  })
})

test.describe('Courselist saving-related functions work', () => {
  test.beforeEach(async ({ page }) => {
    await openSearch(page)
    await openCompletedCoursesModal(page)
    if (await page.getByTestId('history-search').getByRole('combobox').isVisible()) {
      await deleteAllPreviousSearches(page)
    } else {
      await expect(page.getByText('You have no previous searches.')).toBeVisible()
    }
  })

  test('Course list can be saved', async ({ page }) => {
    const courseList = generateCourseListName()
    const courses = ['CSM14204', 'TKT10004']
    await createCourseList(page, courses, courseList)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedCourselist(page, courseList)
    await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue(courses.join(', '))
  })

  test('Course list can be deleted', async ({ page }) => {
    const courseList = generateCourseListName()
    await createCourseList(page, ['CSM14204', 'TKT10004'], courseList)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedCourselist(page, courseList)
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('You have no previous searches.')).toBeVisible()
  })

  test('Course list can be updated', async ({ page }) => {
    const courseList = generateCourseListName()
    await createCourseList(page, ['CSM14204', 'TKT10004'], courseList)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedCourselist(page, courseList)
    await page.getByTestId('course-list-input').getByRole('textbox').pressSequentially(',TKT10001')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(savedSearchUrl)
    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedCourselist(page, courseList)
    await expect(page.getByTestId('course-list-input').getByRole('textbox')).toHaveValue('CSM14204, TKT10004, TKT10001')
  })

  test('Saved search redirects to its own url and can be reloaded', async ({ page }) => {
    const searchName = generateCourseListName()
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

  test('Saved search stores student numbers', async ({ page }) => {
    const searchName = generateCourseListName()
    await page.getByTestId('student-no-input').getByRole('textbox').fill(studentSet1.join('\n'))
    await page.getByTestId('course-list-input').getByRole('textbox').fill(coursesSet1.join('\n'))
    await page.getByTestId('search-name').getByRole('textbox').fill(searchName)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page).toHaveURL(savedSearchUrl)

    await openSearch(page)
    await openCompletedCoursesModal(page)
    await selectSavedCourselist(page, searchName)
    await expect(page.getByTestId('student-no-input').getByRole('textbox')).toHaveValue(studentSet1.join(', '))
  })
})
