import { expect } from '@playwright/test'
import { checkTableStats, init } from '../support/commands'
import { test } from '../support/fixtures'
import { getEmptyYears } from './helper'

test.describe('Basic information tab', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
    await page.getByTestId('year-toggle').click() // NOTE: Tests are written for calendar years
  })

  // If the backend breaks for one of the sections, the section header is not rendered and this will fail
  test('loads all sections', async ({ page }) => {
    await expect(page.getByTestId('students-of-the-study-programme-section')).toBeVisible()
    await expect(page.getByTestId('credits-produced-by-the-study-programme-section')).toBeVisible()
    await expect(page.getByTestId('graduated-and-thesis-writers-of-the-programme-section')).toBeVisible()
    await expect(page.getByTestId('programmes-before-or-after-section')).toBeVisible()
    await expect(page.getByTestId('average-graduation-times-section')).toBeVisible()
  })

  test('shows correct students', async ({ page }) => {
    const years = getEmptyYears()
    const tableContents = [
      // [Year, Started studying, Accepted, Graduated, Cancelled, Transferred Away, Transferred to]
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0]),
      [2023, 8, 8, 26, 2, 0, 0],
      [2022, 25, 26, 47, 0, 1, 3],
      [2021, 29, 32, 48, 1, 0, 2],
      [2020, 26, 27, 12, 0, 1, 3],
      [2019, 28, 34, 1, 0, 0, 1],
      [2018, 40, 45, 0, 0, 0, 1],
      [2017, 41, 47, 0, 0, 0, 0],
    ]
    await checkTableStats(page, tableContents, 'students-of-the-study-programme')
  })

  test('shows correct credits', async ({ page }) => {
    const years = getEmptyYears()
    const tableContents = [
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      [2023, 1519, 1519, 0, 0, 0, 0, 0, 222, 0],
      [2022, 3235, 3205, 0, 0, 30, 0, 0, 209, 0],
      [2021, 5133, 5108, 0, 0, 25, 0, 0, 428, 25],
      [2020, 5801, 5796, 0, 0, 5, 0, 0, 94, 10],
      [2019, 5305, 5305, 0, 0, 0, 0, 0, 162, 0],
      [2018, 3442, 3432, 0, 0, 10, 0, 0, 21, 0],
      [2017, 1211, 1211, 0, 0, 0, 0, 0, 189, 0],
    ]
    await checkTableStats(page, tableContents, 'credits-produced-by-the-study-programme')
  })

  test('shows correct thesis writers and graduates', { tag: '@requires-ci' }, async ({ page }) => {
    const years = getEmptyYears()
    const tableContents = [
      // [Year, Graduated, Wrote thesis]
      ...years.map(year => [year, 0, 0]),
      [2023, 26, 5],
      [2022, 47, 13],
      [2021, 48, 76],
      [2020, 12, 23],
      [2019, 1, 19],
      [2018, 0, 0],
      [2017, 0, 1],
    ]
    await checkTableStats(page, tableContents, 'graduated-and-graduations-of-the-programme')
  })

  test('excluding special study rights updates the data', { tag: '@requires-ci' }, async ({ page }) => {
    await page.getByTestId('study-right-toggle').click()
    const years = getEmptyYears()
    const studentTableContents = [
      // [Year, Started studying, Accepted, Graduated, Cancelled]
      ...years.map(year => [year, 0, 0, 0, 0]),
      [2023, 8, 8, 24, 2],
      [2022, 25, 26, 43, 0],
      [2021, 29, 32, 47, 1],
      [2020, 26, 27, 11, 0],
      [2019, 28, 34, 1, 0],
      [2018, 40, 45, 0, 0],
      [2017, 41, 47, 0, 0],
    ]
    await checkTableStats(page, studentTableContents, 'students-of-the-study-programme')
    const graduatedTableContents = [
      // [Year, Graduated, Wrote thesis]
      ...years.map(year => [year, 0, 0]),
      [2023, 24, 5],
      [2022, 43, 12],
      [2021, 47, 69],
      [2020, 11, 22],
      [2019, 1, 18],
      [2018, 0, 0],
      [2017, 0, 1],
    ]
    await checkTableStats(page, graduatedTableContents, 'graduated-and-graduations-of-the-programme')
  })

  test('switching to academic years updates the data', { tag: '@requires-ci' }, async ({ page }) => {
    await page.getByTestId('year-toggle').click()
    const isAcademicYear = true
    const years = getEmptyYears(isAcademicYear)
    const studentTableContents = [
      // [Year, Started studying, Accepted, Graduated, Cancelled, Transferred away, Transferred to]
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0]),
      ['2023 - 2024', 8, 8, 4, 1, 0, 0],
      ['2022 - 2023', 25, 26, 35, 1, 0, 0],
      ['2021 - 2022', 29, 32, 58, 1, 1, 5],
      ['2020 - 2021', 26, 27, 30, 0, 0, 3],
      ['2019 - 2020', 28, 34, 7, 0, 1, 1],
      ['2018 - 2019', 40, 45, 0, 0, 0, 1],
      ['2017 - 2018', 41, 47, 0, 0, 0, 0],
    ]
    await checkTableStats(page, studentTableContents, 'students-of-the-study-programme')

    const creditTableContents = [
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ['2023 - 2024', 160, 160, 0, 0, 0, 0, 0, 67, 0],
      ['2022 - 2023', 2725, 2720, 0, 0, 5, 0, 0, 337, 0],
      ['2021 - 2022', 4092, 4042, 0, 0, 50, 0, 0, 198, 0],
      ['2020 - 2021', 5420, 5415, 0, 0, 5, 0, 0, 321, 25],
      ['2019 - 2020', 6043, 6043, 0, 0, 0, 0, 0, 101, 10],
      ['2018 - 2019', 4856, 4851, 0, 0, 5, 0, 0, 107, 0],
      ['2017 - 2018', 2350, 2345, 0, 0, 5, 0, 0, 26, 0],
    ]
    await checkTableStats(page, creditTableContents, 'credits-produced-by-the-study-programme')
    // await page.getByTestId('year-toggle').click()
  })

  test('graphs render', { tag: '@requires-ci' }, async ({ page }) => {
    const graph = page.getByTestId('students-of-the-study-programme-line-graph-section')
    await expect(graph.getByText('Started studying')).toBeVisible()
    await expect(graph.getByText('Accepted')).toBeVisible()
    await expect(graph.getByText('Graduated')).toBeVisible()
    await expect(graph.getByText('Cancelled')).toBeVisible()
    await expect(graph.getByText('Transferred away')).toBeVisible()
    await expect(graph.getByText('Transferred to')).toBeVisible()

    const creditsBarChart = page.getByTestId('credits-produced-by-the-study-programme-stacked-bar-chart-section')
    await expect(creditsBarChart.getByText('Degree students')).toBeVisible()
    await expect(creditsBarChart.getByText('Transferred')).toBeVisible()
    await expect(creditsBarChart.getByText('5796')).toBeVisible()
    await expect(creditsBarChart.getByText('428')).toBeVisible()

    const thesisBarChart = page.getByTestId('graduated-and-thesis-writers-of-the-programme-bar-chart-section')
    await expect(thesisBarChart.getByText('Graduated students')).toBeVisible()
    await expect(thesisBarChart.getByText('Wrote thesis')).toBeVisible()
    await expect(thesisBarChart.getByText('47')).toBeVisible()
    await expect(thesisBarChart.getByText('76')).toBeVisible()

    await page.getByTestId('graduation-mode-selector').getByTestId('select-median').click()
    await expect(page.getByTestId('unset-median-bar-chart').getByText('47 graduated')).toBeVisible()

    await page.getByTestId('unset-median-bar-chart').getByText('47 graduated').hover()
    await expect(page.locator('.grad-vals').getByText('47 students graduated in year 2022')).toBeVisible()
    await expect(page.getByText('median study time: 6 semesters')).toBeVisible()
    await expect(page.getByText('24 graduated on time')).toBeVisible()
    await expect(page.getByText('12 graduated max year overtime')).toBeVisible()
    await expect(page.getByText('11 graduated over year late')).toBeVisible()

    const programmesBarChart = page.getByTestId('programmes-before-or-after-stacked-bar-chart-section')
    await expect(programmesBarChart.getByText('Tietojenkäsittelytieteen maisteriohjelma')).toBeVisible()
    await expect(programmesBarChart.getByText('Datatieteen maisteriohjelma')).toBeVisible()
    await expect(programmesBarChart.getByText('Matematiikan ja tilastotieteen maisteriohjelma')).toBeVisible()

    const row = page
      .getByTestId('programmes-before-or-after-data-table')
      .locator('tr')
      .filter({ hasText: 'Matematiikan ja tilastotieteen maisteriohjelma' })
    await expect(row.getByText('33')).toBeVisible()
    await expect(row.getByText('20')).toBeVisible()
    await expect(row.getByText('17')).toBeVisible()
  })
})

test.describe('Graduation times of master programmes', () => {
  test('are split into three graphs', async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matematiikan ja tilastotieteen maisteriohjelma' }).click()
    await page.getByTestId('year-toggle').click() // Tests are written for calendar year

    await page.getByTestId('graduation-mode-selector').getByTestId('select-average').click()

    const masterChart = page
      .getByTestId('unset-graduation-times-section')
      .filter({ hasText: 'Master study right', hasNotText: 'Bachelor +' })
    await expect(masterChart).toBeVisible()
    await expect(masterChart.getByText('2 graduated')).toBeVisible()

    await masterChart.getByText('2 graduated').hover()
    await expect(page.locator('.grad-vals').getByText('2 students graduated in year 2021')).toBeVisible()
    await expect(page.getByText('average study time: 4.5 semesters')).toBeVisible()
    await expect(page.getByText('1 graduated on time')).toBeVisible()
    await expect(page.getByText('1 graduated max year overtime')).toBeVisible()
    await expect(page.getByText('0 graduated over year late')).toBeVisible()

    const bachelorMasterChart = page
      .getByTestId('unset-graduation-times-section')
      .filter({ hasText: 'Bachelor + master study right' })
    await expect(bachelorMasterChart).toBeVisible()
    await expect(bachelorMasterChart.getByText('11 graduated')).toBeVisible()

    await bachelorMasterChart.getByText('11 graduated').hover()
    await expect(page.locator('.grad-vals').getByText('11 students graduated in year 2023')).toBeVisible()
    await expect(page.getByText('average study time: 11.18 semesters')).toBeVisible()
    await expect(page.getByText('4 graduated on time')).toBeVisible()
    await expect(page.getByText('6 graduated max year overtime')).toBeVisible()
    await expect(page.getByText('1 graduated over year late')).toBeVisible()
  })
})
