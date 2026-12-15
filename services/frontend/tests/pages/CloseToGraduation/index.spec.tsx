import { test, expect } from '@playwright/experimental-ct-react'
import type { Locator, Page } from 'playwright/test'

import { CloseToGraduation } from '@/pages/CloseToGraduation'
import type { CloseToGraduationResBody } from '@oodikone/shared/routes/closeToGraduation'
import { ReduxWrapper } from '../../ReduxWrapper'
import {
  bachelorStudents,
  closeToGraduationResponse,
  facultyNames,
  masterStudent,
  programmeCodes,
  programmeNames,
  semestersResponse,
} from './fixtures'

const allBachelorStudentNumbers = Object.values(bachelorStudents).map(student => student.student.studentNumber)

const table = (page: Page) => page.locator('[data-cy="close-to-graduation-table"]')
const summary = (page: Page) => page.locator('[data-cy="close-to-graduation-filter-summary"]')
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
  await page.locator(`[data-cy="${filterKey}-selector"] input`).click()
  await page.locator(`[data-cy="${filterKey}-popper"]`).getByRole('option', { name: optionText }).click()
}

const toggle = (page: Page, filterKey: string, choice: 'All' | 'Yes' | 'No'): Locator =>
  page.locator(`[data-cy="${filterKey}-toggle"]`).getByRole('button', { name: choice, exact: true })

const mountPage = async (page: Page, mount: (component: React.JSX.Element) => Promise<Locator>, search = '') => {
  if (search) await page.evaluate(query => window.history.replaceState(null, '', `/?${query}`), search)
  const component = await mount(<ReduxWrapper component={<CloseToGraduation />} />)
  await expect(page.getByText('Filter students close to graduation')).toBeVisible()
  return component
}

test.describe('Close to graduation', () => {
  let response: CloseToGraduationResBody

  test.beforeEach(async ({ page, router }) => {
    response = closeToGraduationResponse
    await page.clock.setSystemTime('2026-03-06')
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: ['fullSisuAccess'] } } }))
    await router.route('**/api/semesters/codes', route => route.fulfill({ json: semestersResponse }))
    await router.route('**/api/close-to-graduation', route => route.fulfill({ json: response }))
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

    await page.locator('[data-cy="programme-selector"] input').click()
    const programmeOptions = page.locator('[data-cy="programme-popper"]').getByRole('option')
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

    await page.locator('[data-cy="clear-filters"]').click()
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
    await mountPage(page, mount, `programme=${programmeCodes.mathematics}`)

    await expect(bachelorTab(page)).toHaveAttribute('aria-selected', 'true')
    await expectStudentsShown(page, [bachelorStudents.mathematics.student.studentNumber], 3)
    await expect(summary(page)).toContainText(programmeNames.mathematics)
  })

  test('opens the master tab when the url filters match master programmes', async ({ mount, page }) => {
    await mountPage(page, mount, `programme=${programmeCodes.computerScienceMaster}`)

    await expect(masterTab(page)).toHaveAttribute('aria-selected', 'true')
    await expectStudentsShown(page, [masterStudent.student.studentNumber], 1)
  })

  test('ignores unknown url filter values', async ({ mount, page }) => {
    await mountPage(page, mount, 'programme=UNKNOWN&faculty=H99')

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
