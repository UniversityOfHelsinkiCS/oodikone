import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import {
  checkTableContents,
  toggleShowGrades,
  toggleSeparateBySemesters,
  openAttemptsTab,
  searchByCourseCode,
  clickAway,
} from './helper'

// TODO: Test the pass rate and grade distribution charts and the Show relative toggle
// TODO: Test Export to Excel (assert that the file was downloaded, see other tests for examples)
// TODO: Test population link status (should be disabled for empty rows)

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test.describe('Combine substitutions off', () => {
  test.beforeEach(async ({ page }) => {
    await expect(page).toHaveURL('/coursestatistics')
    await expect(page.getByText('Search for courses')).toBeVisible()

    await page.getByTestId('combine-substitutions-toggle').click()
    await expect(page.getByTestId('combine-substitutions-toggle')).not.toBeChecked()

    await searchByCourseCode(page, 'TKT10002')
    await page.getByTestId(`course-TKT10002`).click()

    await expect(page.getByText('Search for courses')).not.toBeVisible()
    await expect(page.getByText('Ohjelmoinnin perusteet')).toBeVisible() // TKT10002
  })

  test('time range has correct options', async ({ page }) => {
    await page.getByTestId('FromYearSelector').click()
    await expect(page.getByTestId('FromYearSelectorOption2016-2017')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('[data-cy^="FromYearSelectorOption"]')).toHaveCount(8)
    await clickAway(page)

    await page.getByTestId('ToYearSelector').click()
    await expect(page.getByTestId('ToYearSelectorOption2023-2024')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('[data-cy^="ToYearSelectorOption"]')).toHaveCount(8)
    await clickAway(page)

    await expect(page.getByText('Show population')).toBeEnabled()
  })

  test.describe('Students tab', () => {
    test.describe('Info box opens for', () => {
      test('student statistics table', async ({ page }) => {
        await page.getByTestId('StudentStatistics-info-box-button').click()
        await expect(page.getByTestId('StudentStatistics-info-box-content').getByText('Table - Students')).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })

      test('pass rate', async ({ page }) => {
        await page.getByTestId('PassRateStudents-info-box-button').click()
        await expect(
          page.getByTestId('PassRateStudents-info-box-content').getByText('Pass rate - Students')
        ).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })

      test('grade distribution', async ({ page }) => {
        await toggleShowGrades(page)
        await page.getByTestId('GradeDistribution-info-box-button').click()
        await expect(
          page.getByTestId('GradeDistribution-info-box-content').getByText('Grade distribution')
        ).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })
    })

    test('Show grades off, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 160, 140, 6, 14, '87.50 %', '12.50 %'],
        ['2023-2024', 7, 1, 0, 6, '14.29 %', '85.71 %'],
        ['2022-2023', 30, 27, 0, 3, '90.00 %', '10.00 %'],
        ['2021-2022', 20, 15, 0, 5, '75.00 %', '25.00 %'],
        ['2020-2021', 23, 23, 0, null, '100.00 %', '0.00 %'],
        ['2019-2020', 28, 28, 0, null, '100.00 %', '0.00 %'],
        ['2018-2019', 28, 26, 2, null, '92.86 %', '7.14 %'],
        ['2017-2018', 23, 19, 4, null, '82.61 %', '17.39 %'],
        ['2016-2017', 1, 1, 0, null, '100.00 %', '0.00 %'],
      ]
      await checkTableContents(page, tableContents)
    })

    test('Show grades off, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 160, 140, 6, 14, '87.50 %', '12.50 %'],
        ['Syksy 2023', 7, 1, 0, 6, '14.29 %', '85.71 %'],
        ['Kevät 2023', 9, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 18, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 9, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 11, 6, 0, 5, '54.55 %', '45.45 %'],
        ['Kevät 2021', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 19, 19, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 24, 24, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2019', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 20, 18, 2, null, '90.00 %', '10.00 %'],
        ['Kevät 2018', 16, 12, 4, null, '75.00 %', '25.00 %'],
        ['Syksy 2017', 7, 7, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2016', 1, 1, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Fail, 1, 2, 3, 4, 5, Pass, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 160, 6, 3, 8, 5, 24, 99, 1, 14, '87.50 %', '12.50 %'],
        ['2023-2024', 7, 0, 0, 0, 0, 0, 1, 0, 6, '14.29 %', '85.71 %'],
        ['2022-2023', 30, 0, 0, 0, 0, 6, 21, 0, 3, '90.00 %', '10.00 %'],
        ['2021-2022', 20, 0, 0, 0, 0, 2, 13, 0, 5, '75.00 %', '25.00 %'],
        ['2020-2021', 23, 0, 0, 2, 0, 2, 18, 1, null, '100.00 %', '0.00 %'],
        ['2019-2020', 28, 0, 1, 4, 1, 5, 17, 0, null, '100.00 %', '0.00 %'],
        ['2018-2019', 28, 2, 2, 1, 2, 3, 18, 0, null, '92.86 %', '7.14 %'],
        ['2017-2018', 23, 4, 0, 1, 2, 5, 11, 0, null, '82.61 %', '17.39 %'],
        ['2016-2017', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Fail, 1, 2, 3, 4, 5, Pass, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 160, 6, 3, 8, 5, 24, 99, 1, 14, '87.50 %', '12.50 %'],
        ['Syksy 2023', 7, 0, 0, 0, 0, 0, 1, 0, 6, '14.29 %', '85.71 %'],
        ['Kevät 2023', 9, 0, 0, 0, 0, 3, 6, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 0, 0, 0, 0, 3, 15, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 9, 0, 0, 0, 0, 2, 7, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 11, 0, 0, 0, 0, 0, 6, 0, 5, '54.55 %', '45.45 %'],
        ['Kevät 2021', 4, 0, 0, 0, 0, 0, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 19, 0, 0, 2, 0, 2, 14, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 4, 0, 1, 0, 1, 0, 2, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 24, 0, 0, 4, 0, 5, 15, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2019', 8, 0, 0, 0, 1, 1, 6, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 20, 2, 2, 1, 1, 2, 12, 0, null, '90.00 %', '10.00 %'],
        ['Kevät 2018', 16, 4, 0, 1, 0, 3, 8, 0, null, '75.00 %', '25.00 %'],
        ['Syksy 2017', 7, 0, 0, 0, 2, 2, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2016', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
      ]
      // Semesters have to be toggled first as it triggers a content reload and disables grade toggle
      await toggleSeparateBySemesters(page)
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })
  })

  test.describe('Attempts tab', () => {
    test.beforeEach(async ({ page }) => {
      await openAttemptsTab(page)
    })

    test.describe('Info box opens for', () => {
      test('attempt statistics table', async ({ page }) => {
        await page.getByTestId('AttemptStatistics-info-box-button').click()
        await expect(page.getByTestId('AttemptStatistics-info-box-content').getByText('Table - Attempts')).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })

      test('pass rate', async ({ page }) => {
        await page.getByTestId('PassRateAttempts-info-box-button').click()
        await expect(
          page.getByTestId('PassRateAttempts-info-box-content').getByText('Pass rate - Attempts')
        ).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })

      test('grade distribution', async ({ page }) => {
        await toggleShowGrades(page)
        await page.getByTestId('GradeDistribution-info-box-button').click()
        await expect(
          page.getByTestId('GradeDistribution-info-box-content').getByText('Grade distribution')
        ).toBeVisible()
        await page.getByLabel('close-infobox').click()
      })
    })

    test('Show grades off, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, Passed, Failed, Pass rate, Enrollments]
        ['Total', 156, 140, 16, '89.74 %', 73],
        ['2023-2024', 7, 1, 0, '14.29 %', 7],
        ['2022-2023', 43, 27, 0, '62.79 %', 43],
        ['2021-2022', 23, 15, 0, '65.22 %', 23],
        ['2020-2021', 23, 23, 0, '100.00 %', null],
        ['2019-2020', 29, 28, 1, '96.55 %', null],
        ['2018-2019', 32, 26, 6, '81.25 %', null],
        ['2017-2018', 28, 19, 9, '67.86 %', null],
        ['2016-2017', 1, 1, 0, '100.00 %', null],
      ]
      await checkTableContents(page, tableContents)
    })

    test('Show grades off, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 160, 140, 6, 14, '87.50 %', '12.50 %'],
        ['Syksy 2023', 7, 1, 0, 6, '14.29 %', '85.71 %'],
        ['Kevät 2023', 9, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 18, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 9, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 11, 6, 0, 5, '54.55 %', '45.45 %'],
        ['Kevät 2021', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 19, 19, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 24, 24, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2019', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 20, 18, 2, null, '90.00 %', '10.00 %'],
        ['Kevät 2018', 16, 12, 4, null, '75.00 %', '25.00 %'],
        ['Syksy 2017', 7, 7, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2016', 1, 1, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, 0, 1, 2, 3, 4, 5, Pass]
        ['Total', 156, 16, 3, 8, 5, 24, 99, 1],
        ['2023-2024', 7, 0, 0, 0, 0, 0, 1, 0],
        ['2022-2023', 43, 0, 0, 0, 0, 6, 21, 0],
        ['2021-2022', 23, 0, 0, 0, 0, 2, 13, 0],
        ['2020-2021', 23, 0, 0, 2, 0, 2, 18, 1],
        ['2019-2020', 29, 1, 1, 4, 1, 5, 17, 0],
        ['2018-2019', 32, 6, 2, 1, 2, 3, 18, 0],
        ['2017-2018', 28, 9, 0, 1, 2, 5, 11, 0],
        ['2016-2017', 1, 0, 0, 0, 0, 1, 0, 0],
      ]
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, 0, 1, 2, 3, 4, 5, Pass]
        ['Total', 160, 6, 3, 8, 5, 24, 99, 1, 14, '87.50 %', '12.50 %'],
        ['Syksy 2023', 7, 0, 0, 0, 0, 0, 1, 0, 6, '14.29 %', '85.71 %'],
        ['Kevät 2023', 9, 0, 0, 0, 0, 3, 6, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 0, 0, 0, 0, 3, 15, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 9, 0, 0, 0, 0, 2, 7, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 11, 0, 0, 0, 0, 0, 6, 0, 5, '54.55 %', '45.45 %'],
        ['Kevät 2021', 4, 0, 0, 0, 0, 0, 4, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 19, 0, 0, 2, 0, 2, 14, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 4, 0, 1, 0, 1, 0, 2, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 24, 0, 0, 4, 0, 5, 15, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2019', 8, 0, 0, 0, 1, 1, 6, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 20, 2, 2, 1, 1, 2, 12, 0, null, '90.00 %', '10.00 %'],
        ['Kevät 2018', 16, 4, 0, 1, 0, 3, 8, 0, null, '75.00 %', '25.00 %'],
        ['Syksy 2017', 7, 0, 0, 0, 2, 2, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2016', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })
  })
})
