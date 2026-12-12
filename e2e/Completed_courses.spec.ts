import { expect, test, type Page } from '@playwright/test'
import { init } from './support/commands'

const studentSet1 = ['433237', '457144', '458090', '474270', '479440']
const coursesSet1 = ['TKT10001', 'TKT10002', 'TKT10003', 'TKT10004']
const savedSearchUrl = /\/completedcoursessearch\/\d+$/

const hasLanded = async (page: Page) => {
  await expect(page.getByRole('button', { name: 'Search completed courses of students' })).toBeVisible()
  await expect(
    page.getByText(
      'Search by a list of student and course numbers to see whether students have completed certain courses yet'
    )
  ).toBeVisible()
}

const openSearch = async (page: Page) => {
  await init(page, '/completedcoursessearch')
  await hasLanded(page)
}

const openCompletedCoursesModal = async (page: Page) => {
  await page.getByRole('button', { name: 'Search completed courses of students' }).click()
}

const selectSavedCourselist = async (page: Page, name: string) => {
  const searchInput = page.getByTestId('history-search').getByRole('combobox')
  await searchInput.fill(name)
  await page.getByRole('option', { name }).click()
}

const deleteAllPreviousSearches = async (page: Page) => {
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

const createCourseList = async (page: Page, courseCodes: string[], courseListName: string) => {
  await openSearch(page)
  await openCompletedCoursesModal(page)
  await page.getByTestId('course-list-input').getByRole('textbox').fill(courseCodes.join('\n'))
  await page.getByTestId('search-name').getByRole('textbox').fill(courseListName)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page).toHaveURL(savedSearchUrl)
}

const generateCourseListName = () => `TEST-course-list-${Date.now()}`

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
