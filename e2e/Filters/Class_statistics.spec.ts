import { expect, test, type Page } from '@playwright/test'
import { init } from '../support/commands'
import { checkFilteredStudentCount, selectDropdownOption } from './helper'

const navigateInApp = async (page: Page, path: string) => {
  await page.evaluate(url => {
    window.history.pushState({}, '', url)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

const pathToMathMSc2020 = '/populations?years=2020&programme=MH50_001&semesters=FALL&semesters=SPRING'
const pathToMathBSc2017 = '/populations?years=2017&programme=KH50_001&semesters=FALL&semesters=SPRING'
const defaultMScStudents = 26

test.describe('Population Statistics with a bachelor', () => {
  test('Study right type filter is not visible', async ({ page }) => {
    await init(page, '/populations?years=2020&programme=KH50_001&semesters=FALL&semesters=SPRING')
    await expect(page.getByTestId('filtered-students')).toBeVisible()
    await expect(page.getByTestId('graduatedFromProgrammeFilter-filter-card')).toBeVisible()
    await expect(page.getByTestId('studyRightTypeFilter-filter-card')).not.toBeVisible()
  })
})

test.describe("Population statistics with a master's programme", () => {
  test.beforeEach(async ({ page }) => {
    await init(page, pathToMathMSc2020)
  })

  test('Study track filter works', async ({ page }) => {
    await selectDropdownOption(page, 'studyTrackFilter', 'Matematiikka ja soveltava matematiikka (MAST-MSM)')
    await checkFilteredStudentCount(page, 15)
    await page.getByTestId('studyTrackFilter-clear').click()
    await checkFilteredStudentCount(page, defaultMScStudents)
  })

  test('Filter selections are reset when moving to another population', async ({ page }) => {
    await selectDropdownOption(page, 'studyTrackFilter', 'Matematiikka ja soveltava matematiikka (MAST-MSM)')
    await checkFilteredStudentCount(page, 15)
    await expect(page.getByTestId('studyTrackFilter-filter-card')).toHaveAttribute('data-active', 'true')

    await navigateInApp(page, pathToMathBSc2017)

    await expect(page.getByText('KH50_001', { exact: false }).first()).toBeVisible()
    await expect(page.getByTestId('studyTrackFilter-filter-card')).toHaveAttribute('data-active', 'false')
  })

  test('Study right type filter works', async ({ page }) => {
    const filter = page.getByTestId('studyRightTypeFilter-header')
    await filter.click()
    for (const [value, count] of [
      ['Bachelor + master', 24],
      ['Master only', 2],
      ['All', defaultMScStudents],
    ] as const) {
      const option = page
        .getByTestId('studyRightTypeFilter-filter-card')
        .getByRole('radio', { name: value, exact: true })
      await expect(option).not.toBeChecked()
      await option.click()
      await expect(option).toBeChecked()
      await checkFilteredStudentCount(page, count)
    }
    await filter.click()
  })
})

test.describe('Population Statistics with Bachelor + Master', () => {
  test.beforeEach(async ({ page }) => {
    await init(
      page,
      '/populations?years=2017&programme=KH50_001&showBachelorAndMaster=true&semesters=FALL&semesters=SPRING'
    )
  })

  test('Graduation filter works', async ({ page }) => {
    await page.getByTestId('graduatedFromProgrammeFilter-header').click()

    for (const [value, count] of [
      ["Graduated with Bachelor's", 42],
      ["Graduated with Master's", 18],
      ["Not graduated with Bachelor's", 5],
      ["Not graduated with Master's", 29],
    ] as const) {
      const option = page
        .getByTestId('graduatedFromProgrammeFilter-filter-card')
        .getByRole('radio', { name: value, exact: true })
      await expect(option).not.toBeChecked()
      await option.click()
      await expect(option).toBeChecked()
      await checkFilteredStudentCount(page, count)
    }
  })

  test('Study right status filter works', async ({ page }) => {
    await page.getByTestId('studyRightStatusFilter-header').click()
    for (const [value, count] of [
      ['Active Bachelor study right', 0],
      ['Active Master study right', 0],
      ['Passive Bachelor study right', 5],
      ['Passive Master study right', 24],
    ] as const) {
      const option = page
        .getByTestId('studyRightStatusFilter-filter-card')
        .getByRole('radio', { name: value, exact: true })
      await expect(option).not.toBeChecked()
      await option.click()
      await expect(option).toBeChecked()
      await checkFilteredStudentCount(page, count)
    }
  })
})
