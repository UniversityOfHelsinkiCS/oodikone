import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { courseData, MAT21003_GROUP_ID, yearlyData, getPercentage, selectCourseStatus, selectYear } from './helper'

test.describe('Numbers should match between', () => {
  test.slow()
  test.setTimeout(180_000) // 3min

  test.describe('Programme courses, Course statistics and Course population (no substitutions, all years)', () => {
    test('in Programme courses', async ({ page }) => {
      await init(page, '/study-programme')
      await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
      await page.getByTestId('ProgrammeCoursesTab').click()
      await expect(page.getByText('Programme courses by credit type')).toBeVisible()

      await page.getByRole('columnheader', { name: 'Total students' }).click()

      const rows = page.locator('tbody tr')
      for (const [index, course] of courseData.entries()) {
        const row = rows.nth(index)
        const [courseOrModule, code, , name, total, passed, notCompleted] = course
        // Not optimal, but not checking all locator("td") matches directly with toHaveText is hard.
        for (const [fieldIndex, field] of [courseOrModule, code, name, total, passed, notCompleted].entries()) {
          await expect(row.locator('td').nth(fieldIndex)).toHaveText(String(field))
        }
      }
    })

    test('in Course statistics', async ({ page }) => {
      for (const [
        _courseOrModule,
        _code,
        groupId,
        name,
        total,
        passed,
        _notCompleted,
        failed,
        enrolledNoGrade,
      ] of courseData) {
        await init(page, `/coursestatistics?courses=${groupId}&substitutions=false`, 'basic')
        await expect(page).toHaveURL(
          url =>
            url.pathname === '/coursestatistics' &&
            url.searchParams.get('courses') === groupId &&
            url.searchParams.get('substitutions') === 'false'
        )
        await expect(page.getByText('Course statistics')).toBeVisible()
        await expect(page.getByText(name)).toBeVisible()

        await selectYear(page, 'FromYearSelector', 'FromYearSelectorOption2017-2018')

        const row = page.locator('tbody tr').first()
        await expect(row.locator('td')).toHaveText(
          [
            'Total',
            total,
            passed,
            failed,
            enrolledNoGrade,
            getPercentage(passed, total),
            getPercentage(failed + enrolledNoGrade, total),
          ].map(String)
        )
      }
    })

    test('in Course population', async ({ page }) => {
      for (const [
        _courseOrModule,
        code,
        groupId,
        name,
        total,
        passed,
        _notCompleted,
        failed,
        enrolledNoGrade,
      ] of courseData) {
        await init(
          page,
          `/coursepopulation?from=${2017 - 1949}&to=${2023 - 1949}&courses=${groupId}&substitutions=false`,
          'basic'
        )
        await expect(page).toHaveURL(
          url =>
            url.pathname === '/coursepopulation' &&
            url.searchParams.get('courses') === groupId &&
            url.searchParams.get('substitutions') === 'false'
        )
        await expect(page.getByText(name)).toBeVisible()

        await page.getByTestId('courseFilter-filter-card').click()
        await page.getByTestId('courseFilter-selector').click()
        await page
          .getByTestId('courseFilter-popper')
          .getByRole('option', { name: `${code} - ${name}` })
          .click()

        for (const [status, expected] of [
          ['All', total],
          ['Passed', passed],
          ['Failed', failed],
          ['Enrolled, No Grade', enrolledNoGrade],
        ] as const) {
          await selectCourseStatus(page, groupId, status)
          await expect(page.getByText(`Students (${expected})`)).toBeVisible()
        }
      }
    })
  })

  test.describe('Programme courses, Course statistics and Course population (no substitutions, single years, single course)', () => {
    test('in Programme courses', async ({ page }) => {
      await init(page, '/study-programme')
      await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
      await page.getByTestId('ProgrammeCoursesTab').click()

      for (const [year, total, passed, _failed, _enrolledNoGrade, notCompleted] of yearlyData) {
        await selectYear(page, 'to-year-select', `to-year-select-option-${year}`)
        await selectYear(page, 'from-year-select', `from-year-select-option-${year}`)

        const row = page.locator('tbody tr').filter({ hasText: 'MAT21003' })
        await expect(row.locator('td').nth(3)).toContainText(String(total))
        await expect(row.locator('td').nth(4)).toContainText(String(passed))
        await expect(row.locator('td').nth(5)).toContainText(String(notCompleted))
      }
    })

    test('in Course statistics', async ({ page }) => {
      for (const [year, total, passed, failed, enrolledNoGrade] of yearlyData) {
        await init(page, `/coursestatistics?courses=${MAT21003_GROUP_ID}&substitutions=false`, 'basic')
        await expect(page).toHaveURL(
          url =>
            url.pathname === '/coursestatistics' &&
            url.searchParams.get('courses') === MAT21003_GROUP_ID &&
            url.searchParams.get('substitutions') === 'false'
        )
        const yearString = `${year}-${year + 1}`

        await selectYear(page, 'ToYearSelector', `ToYearSelectorOption${yearString}`)
        await selectYear(page, 'FromYearSelector', `FromYearSelectorOption${yearString}`)
        await expect(page.getByText('Student statistics')).toBeVisible()
        await expect(page.locator('tbody tr')).toHaveCount(2)

        const row = page.locator('tbody tr').filter({ hasText: 'Total' })

        await expect(row.locator('td')).toHaveText(
          [
            'Total',
            total,
            passed,
            failed,
            enrolledNoGrade,
            getPercentage(passed, total),
            getPercentage(failed + enrolledNoGrade, total),
          ].map(String)
        )
      }
    })

    test('in Course population', async ({ page }) => {
      for (const [year, _total, passed, failed, enrolledNoGrade] of yearlyData) {
        await init(
          page,
          `/coursepopulation?from=${year - 1949}&to=${year - 1949}&courses=${MAT21003_GROUP_ID}&substitutions=false`,
          'basic'
        )
        await expect(page).toHaveURL(
          url =>
            url.pathname === '/coursepopulation' &&
            url.searchParams.get('courses') === MAT21003_GROUP_ID &&
            url.searchParams.get('substitutions') === 'false'
        )
        await expect(page.getByText('Vektorianalyysi I')).toBeVisible()

        await page.getByTestId('courseFilter-filter-card').click()
        await page.getByTestId('courseFilter-selector').click()
        await page
          .getByTestId('courseFilter-popper')
          .getByRole('option', { name: 'MAT21003 - Vektorianalyysi I' })
          .click()

        for (const [status, expected] of [
          ['All', _total],
          ['Passed', passed],
          ['Failed', failed],
          ['Enrolled, No Grade', enrolledNoGrade],
        ] as const) {
          await selectCourseStatus(page, MAT21003_GROUP_ID, status)
          await expect(page.getByText(`Students (${expected})`)).toBeVisible()
        }
      }
    })
  })
})
