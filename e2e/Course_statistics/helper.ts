import { expect, Page } from '@playwright/test'

export const checkGradeTable = async (page: Page, gradesTableContents: (string | number | null)[][]) => {
  await page.getByTestId('Grade distribution').click()

  const rows = page.getByTestId('Grade distribution-data').locator('table > tbody').first().locator('tr')
  await expect(rows.locator('td')).toContainText(
    gradesTableContents.flatMap(values => values.map(value => (value === null ? '' : String(value))))
  )
  await expect(rows).toHaveCount(gradesTableContents.length)
}

export const checkTableContents = async (page: Page, contents: (string | number | null)[][]) => {
  const rows = page.locator('table tbody').locator('tr')
  await expect(rows.locator('td')).toHaveText(
    contents.flatMap(values => values.map(value => (value === null ? '' : String(value))))
  )
  await expect(rows).toHaveCount(contents.length)
}

export const toggleShowGrades = async (page: Page) => {
  await page.getByTestId('gradeToggle').click()
}

export const toggleSeparateBySemesters = async (page: Page) => {
  await page.getByTestId('separateToggle').click()
}

export const openStudentsTab = async (page: Page) => {
  await page.getByTestId('StudentsTab').click()
}

export const openAttemptsTab = async (page: Page) => {
  await page.getByTestId('AttemptsTab').click()
}

export const searchByCourseName = async (page: Page, courseName: string) => {
  await page.getByPlaceholder('Search by course name').fill(courseName)
}

export const searchByCourseCode = async (page: Page, courseCode: string) => {
  await page.getByPlaceholder('Search by course code').fill(courseCode)
}

export const clickNewQueryButton = async (page: Page) => {
  await page.getByTestId('NewQueryButton').click()
}

export const selectFromYear = async (page: Page, year: string) => {
  await page.getByTestId('FromYearSelector').click()
  await page.getByTestId(`FromYearSelectorOption${year}`).click()
}

export const openSummaryTab = async (page: Page) => {
  await page.getByTestId('SummaryTab').click()
}

export const clickAway = async (page: Page) => {
  await page.locator('body').click({ position: { x: 0, y: 0 } })
}

export const TKT20003 = { code: 'TKT20003', groupId: 'hy-CU-118024775' }
export const TKT20001 = { code: 'TKT20001', groupId: 'hy-CU-118024656' }
export const TKT10002 = { code: 'TKT10002', groupId: 'hy-CU-118023867' }
export const KK_RUKIRJ = { code: 'KK-RUKIRJ', groupId: 'hy-CU-117995649' }
export const course50131 = { code: '50131', groupId: 'hy-CU-2014787' }
export const course200012 = { code: '200012', groupId: 'hy-CU-53928369' }
export const BSCS1001 = { code: 'BSCS1001', groupId: 'hy-CU-128548227' }
export const BSCS1003 = { code: 'BSCS1003', groupId: 'hy-CU-128550261' }
export const TKT10004 = { code: 'TKT10004', groupId: 'hy-CU-118023990' }
