import { test, expect } from '../../fixtures'
import type { Locator, Page, PlaywrightTestArgs } from '@playwright/test'

import type { CloseToGraduationResBody } from '@oodikone/shared/routes/closeToGraduation'
import {
  bachelorStudents,
  closeToGraduationResponse,
  facultyNames,
  masterStudent,
  programmeNames,
  semestersResponse,
} from './fixtures'

const allBachelorStudentNumbers = Object.values(bachelorStudents).map(student => student.student.studentNumber)

const table = (page: Page) => page.getByTestId('close-to-graduation-table')
const summary = (page: Page) => page.getByTestId('close-to-graduation-filter-summary')
const bachelorTab = (page: Page) => page.getByRole('tab', { name: "Bachelor's programmes" })
const masterTab = (page: Page) => page.getByRole('tab', { name: "Master's and licentiate's programmes" })

const expectStudentsShown = async (page: Page, shown: string[], total: number) => {
  await expect(summary(page)).toContainText(`Showing ${shown.length} of ${total} students`)
  const rows = table(page).locator('tbody tr')
  await expect(rows).toHaveCount(shown.length)
  for (const studentNumber of shown) {
    await expect(rows.filter({ hasText: studentNumber })).toHaveCount(1)
  }
}

const selectOption = async (page: Page, filterKey: string, optionText: string) => {
  await page.getByTestId(`${filterKey}-selector`).locator(`input`).click()
  await page.getByTestId(`${filterKey}-popper`).getByRole('option', { name: optionText }).click()
}

const toggle = (page: Page, filterKey: string, choice: 'All' | 'Yes' | 'No'): Locator =>
  page.getByTestId(`${filterKey}-toggle`).getByRole('button', { name: choice, exact: true })

const mountPage = async (page: Page, mount: PlaywrightTestArgs['mount'], story = 'Default') => {
  const component = await mount(`pages/CloseToGraduation/CloseToGraduation/${story}`)
  await expect(page.getByText('Filter students close to graduation')).toBeVisible()
  return component
}

test.describe('Close to graduation', () => {
  test.use({ user: { roles: ['fullSisuAccess'] } })

  let response: CloseToGraduationResBody

  test.beforeEach(async ({ page }) => {
    response = closeToGraduationResponse
    await page.clock.setSystemTime('2026-03-06')
    await page.route('**/api/semesters/codes', route => route.fulfill({ json: semestersResponse }))
    await page.route('**/api/close-to-graduation', route => route.fulfill({ json: response }))
  })

  test('shows all bachelor students by default', async ({ mount, page }) => {
    await mountPage(page, mount)

    await expect(bachelorTab(page)).toHaveAttribute('aria-selected', 'true')
    await expectStudentsShown(page, allBachelorStudentNumbers, 3)
    await expect(page.getByText('Last updated:')).toBeVisible()
  })

  test('shows master students on the master tab', async ({ mount, page }) => {
    await mountPage(page, mount)

    await masterTab(page).click()
    await expectStudentsShown(page, [masterStudent.student.studentNumber], 1)
  })

  test('opens the master tab and disables the bachelor tab when there are no bachelor students', async ({
    mount,
    page,
  }) => {
    response = { ...closeToGraduationResponse, bachelor: [] }
    await mountPage(page, mount)

    await expect(masterTab(page)).toHaveAttribute('aria-selected', 'true')
    await expect(bachelorTab(page)).toBeDisabled()
    await expectStudentsShown(page, [masterStudent.student.studentNumber], 1)
  })

  test('hides last updated time when the response does not include it', async ({ mount, page }) => {
    response = { ...closeToGraduationResponse, lastUpdated: undefined }
    await mountPage(page, mount)

    await expect(table(page)).toBeVisible()
    await expect(page.getByText('Last updated:')).toHaveCount(0)
  })

  test('shows a message when there are no students', async ({ mount, page }) => {
    response = { bachelor: [], masterAndLicentiate: [] }
    await mountPage(page, mount)

    await expect(page.getByText('No students matching the current filters, or missing access rights.')).toBeVisible()
    await expect(table(page)).toHaveCount(0)
  })

  test('faculty filter narrows students and programme options', async ({ mount, page }) => {
    await mountPage(page, mount)

    await selectOption(page, 'faculty', facultyNames.science)
    await expectStudentsShown(
      page,
      [
        bachelorStudents.computerScienceWithTrack.student.studentNumber,
        bachelorStudents.mathematics.student.studentNumber,
      ],
      3
    )
    await expect(summary(page)).toContainText(facultyNames.science)

    await page.getByTestId('programme-selector').locator('input').click()
    const programmeOptions = page.getByTestId('programme-popper').getByRole('option')
    await expect(programmeOptions).toHaveCount(2)
    await expect(programmeOptions.filter({ hasText: 'Oikeusnotaarin' })).toHaveCount(0)
  })

  test('programme and study track filters narrow students', async ({ mount, page }) => {
    await mountPage(page, mount)

    await selectOption(page, 'programme', programmeNames.computerScience)
    await expectStudentsShown(page, [bachelorStudents.computerScienceWithTrack.student.studentNumber], 3)

    await selectOption(page, 'studyTrack', 'Ohjelmistot')
    await expectStudentsShown(page, [bachelorStudents.computerScienceWithTrack.student.studentNumber], 3)
    await expect(summary(page)).toContainText('Ohjelmistot')
  })

  test('thesis completed filter narrows students', async ({ mount, page }) => {
    await mountPage(page, mount)

    await toggle(page, 'thesisCompleted', 'Yes').click()
    await expectStudentsShown(
      page,
      [bachelorStudents.computerScienceWithTrack.student.studentNumber, bachelorStudents.law.student.studentNumber],
      3
    )
    await expect(summary(page)).toContainText('only students with a completed thesis')

    await toggle(page, 'thesisCompleted', 'No').click()
    await expectStudentsShown(page, [bachelorStudents.mathematics.student.studentNumber], 3)
  })

  test('BSc & MSc study right filter narrows students', async ({ mount, page }) => {
    await mountPage(page, mount)

    await toggle(page, 'isBaMa', 'Yes').click()
    await expectStudentsShown(page, [bachelorStudents.computerScienceWithTrack.student.studentNumber], 3)

    await toggle(page, 'isBaMa', 'No').click()
    await expectStudentsShown(
      page,
      [bachelorStudents.mathematics.student.studentNumber, bachelorStudents.law.student.studentNumber],
      3
    )
  })

  test('shows a message when no students match the filters', async ({ mount, page }) => {
    await mountPage(page, mount)

    await toggle(page, 'isBaMa', 'Yes').click()
    await toggle(page, 'thesisCompleted', 'No').click()

    await expect(summary(page)).toContainText('Showing 0 of 3 students')
    await expect(page.getByText('No students matching the current filters, or missing access rights.')).toBeVisible()
  })

  test('clear filters button resets all filters', async ({ mount, page }) => {
    await mountPage(page, mount)

    await selectOption(page, 'faculty', facultyNames.science)
    await toggle(page, 'thesisCompleted', 'Yes').click()
    await expectStudentsShown(page, [bachelorStudents.computerScienceWithTrack.student.studentNumber], 3)

    await page.getByTestId('clear-filters').click()
    await expectStudentsShown(page, allBachelorStudentNumbers, 3)
    await expect(toggle(page, 'thesisCompleted', 'All')).toHaveAttribute('aria-pressed', 'true')
    await expect(summary(page)).toContainText('all faculties')
  })

  test('keeps filters separately for each tab', async ({ mount, page }) => {
    await mountPage(page, mount)

    await toggle(page, 'thesisCompleted', 'No').click()
    await expectStudentsShown(page, [bachelorStudents.mathematics.student.studentNumber], 3)

    await masterTab(page).click()
    await expectStudentsShown(page, [masterStudent.student.studentNumber], 1)
    await expect(toggle(page, 'thesisCompleted', 'All')).toHaveAttribute('aria-pressed', 'true')

    await bachelorTab(page).click()
    await expectStudentsShown(page, [bachelorStudents.mathematics.student.studentNumber], 3)
  })

  test('preselects filters from the url', async ({ mount, page }) => {
    await mountPage(page, mount, 'MathematicsInUrl')

    await expect(bachelorTab(page)).toHaveAttribute('aria-selected', 'true')
    await expectStudentsShown(page, [bachelorStudents.mathematics.student.studentNumber], 3)
    await expect(summary(page)).toContainText(programmeNames.mathematics)
  })

  test('opens the master tab when the url filters match master programmes', async ({ mount, page }) => {
    await mountPage(page, mount, 'MasterProgrammeInUrl')

    await expect(masterTab(page)).toHaveAttribute('aria-selected', 'true')
    await expectStudentsShown(page, [masterStudent.student.studentNumber], 1)
  })

  test('ignores unknown url filter values', async ({ mount, page }) => {
    await mountPage(page, mount, 'UnknownFiltersInUrl')

    await expectStudentsShown(page, allBachelorStudentNumbers, 3)
    await expect(summary(page)).toContainText('all faculties')
  })

  test('contact information is hidden until toggled on', async ({ mount, page }) => {
    await mountPage(page, mount)
    const { student } = bachelorStudents.mathematics

    await expect(table(page).getByRole('columnheader', { name: 'Email' })).toHaveCount(0)
    await expect(table(page)).not.toContainText(student.name)

    await page.getByLabel('Show contact information').check()
    await expect(table(page).getByRole('columnheader', { name: 'Email', exact: true })).toBeVisible()
    await expect(table(page)).toContainText(student.name)
    await expect(table(page)).toContainText(student.email)
  })

  test('excel export includes only the filtered students', async ({ mount, page }) => {
    await mountPage(page, mount)

    await toggle(page, 'thesisCompleted', 'Yes').click()
    await page.getByRole('button', { name: 'Export to Excel' }).click()

    await expect(page.getByRole('dialog')).toContainText('Exporting 2 rows')
  })
})
