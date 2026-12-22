import { expect } from '@playwright/test'
import { checkTableStats, init } from '../support/commands'
import { test } from '../support/fixtures'
import { getEmptyYears } from './helper'

test.describe('Study tracks and class statistics tab', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
    await page.getByTestId('StudyTracksAndClassStatisticsTab').click()
  })

  test.describe('Info boxes', () => {
    test('Study track overview section', async ({ page }) => {
      await page.getByTestId('study-track-overview-info-box-button').click()
      await expect(
        page.getByTestId('study-track-overview-info-box-content').getByText('Opiskelijat, joiden')
      ).toBeVisible()
      await page.getByLabel('close-infobox').click()
    })

    test('Progress of students section', async ({ page }) => {
      await page.getByTestId('progress-of-students-info-box-button').click()
      await expect(
        page.getByTestId('progress-of-students-info-box-content').getByText('Kuvaa koulutusohjelmassa')
      ).toBeVisible()
      await page.getByLabel('close-infobox').click()
    })

    test('Average graduation times section', async ({ page }) => {
      await page.getByTestId('average-graduation-times-info-box-button').click()
      await expect(
        page.getByTestId('average-graduation-times-info-box-content').getByText('Yksittäinen palkki')
      ).toBeVisible()
      await page.getByLabel('close-infobox').click()
    })
  })

  test('All sections are visible', async ({ page }) => {
    await expect(page.getByTestId('study-track-selector-section')).toBeVisible()
    await expect(page.getByTestId('study-track-overview-section')).toBeVisible()
    await expect(page.getByTestId('progress-of-students-section')).toBeVisible()
    await expect(page.getByTestId('average-graduation-times-section')).toBeVisible()
  })

  test('Students of the degree programme are shown correctly', { tag: '@requires-ci' }, async ({ page }) => {
    const isAcademicYear = true
    const years = getEmptyYears(isAcademicYear)
    const tableContents = [
      // [Year, All, Started studying, Present, Absent, Passive, Graduated, Cancelled, Has recent attainment, Close to graduation, Men, Women, Other/Unknown, Finland, Other]
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ['2023 - 2024', 8, 8, 0, 0, 8, 0, 0, 0, 0, 5, 3, 0, 8, 1],
      ['2022 - 2023', 26, 25, 0, 0, 24, 2, 1, 0, 0, 19, 7, 0, 25, 1],
      ['2021 - 2022', 37, 29, 0, 0, 33, 4, 0, 0, 0, 29, 8, 0, 35, 4],
      ['2020 - 2021', 30, 26, 0, 0, 11, 19, 0, 0, 0, 15, 15, 0, 29, 3],
      ['2019 - 2020', 35, 28, 0, 0, 8, 27, 0, 0, 0, 22, 13, 0, 35, 2],
      ['2018 - 2019', 46, 40, 0, 0, 6, 40, 1, 0, 0, 26, 20, 0, 45, 1],
      ['2017 - 2018', 47, 41, 0, 0, 5, 42, 1, 0, 0, 31, 16, 0, 47, 0],
      ['Total', 229, 197, 0, 0, 95, 134, 3, 0, 0, 147, 82, 0, 224, 12],
    ]
    await checkTableStats(page, tableContents, 'study-tracks-and-class-statistics')
  })

  test('Years in the students table can be expanded and study track data will be shown', async ({ page }) => {
    const totalStats: [string, ...Array<number>] = ['2020 - 2021', 30, 26, 0, 0, 11, 19, 0, 0, 0, 15, 15, 0, 29, 3]
    const table = page.getByTestId('study-tracks-and-class-statistics-data-table').locator('tbody')
    const row = table.locator('tr').filter({ hasText: '2020 - 2021' })

    await expect(row.locator('td')).toHaveCount(15)
    await expect(row.locator('td')).toHaveText(totalStats.map(n => n.toString()))

    const studyTrackStats: [string, ...Array<number>][] = [
      ['Ekonometria (MAT-EKO)', 2, 2, 0, 0, 0, 2, 0, 0, 0, 1, 1, 0, 2, 0],
      ['Matematiikka (MAT-MAT)', 13, 10, 0, 0, 1, 12, 0, 0, 0, 7, 6, 0, 12, 3],
      ['Tietojenkäsittelyteoria (MAT-TIE)', 2, 1, 0, 0, 1, 1, 0, 0, 0, 2, 0, 0, 2, 0],
      ['Tilastotiede (MAT-TIL)', 4, 4, 0, 0, 0, 4, 0, 0, 0, 1, 3, 0, 4, 0],
    ]

    await row.getByTestId('show-study-tracks-button').click()

    await Promise.all(
      studyTrackStats.map(async ([studyTrack, ...stats]) => {
        await expect(page.getByText(studyTrack)).toBeVisible()
        const studyTrackRow = table.locator('tr').filter({ hasText: studyTrack })

        await expect(studyTrackRow.locator('td')).toHaveCount(15)
        await expect(studyTrackRow.locator('td')).toHaveText([studyTrack, ...stats].map(n => n.toString()))
      })
    )

    await row.getByTestId('show-study-tracks-button').click()
    await Promise.all(
      studyTrackStats.map(async ([studyTrack]) => {
        await expect(page.getByText(studyTrack)).not.toBeVisible()
      })
    )
  })

  test.describe('Population link button works for', () => {
    test('a single year', async ({ page }) => {
      await page.getByTestId('2023-population-link-button').click()
      await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
      await expect(page.getByText('Class of 2023 - 2024, 8 students')).toBeVisible()
    })

    test('total', { tag: '@requires-ci' }, async ({ page }) => {
      await page.getByTestId('total-population-link-button').click()
      await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
      await expect(page.getByText('Class of 2017 - 2026, 227 students')).toBeVisible()
    })

    test('Links to class statistics page with study track info included work', async ({ page }) => {
      const table = page.getByTestId('study-tracks-and-class-statistics-data-table').locator('tbody')
      const row = table.locator('tr').filter({ hasText: '2022 - 2023' })

      await row.getByTestId('show-study-tracks-button').click()
      await table.locator('tr').filter({ hasText: 'Matematiikka (MAT-MAT)' }).getByRole('link').click()

      await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
      await expect(page.getByText('Studytrack MAT-MAT')).toBeVisible()
      await expect(page.getByText('Class of 2022 - 2023, 26 students')).toBeVisible()
      await expect(page.getByText('Showing 3 out of 26 students')).toBeVisible()
    })
  })

  test('Student progress data is shown correctly', { tag: '@requires-ci' }, async ({ page }) => {
    const years = getEmptyYears(true)
    const tableContents = [
      // [Year, All, < 30 credits, 30–60 credits, 60–90 credits, 90–120 credits, 120–150 credits, 150–180 credits, ≥ 180 credits, Graduated]
      ...years.map(year => [year, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ['2023 - 2024', 8, 8, 0, 0, 0, 0, 0, 0, 0],
      ['2022 - 2023', 26, 9, 8, 4, 3, 0, 0, 0, 2],
      ['2021 - 2022', 37, 8, 4, 9, 8, 4, 0, 0, 4],
      ['2020 - 2021', 30, 2, 1, 2, 5, 0, 0, 1, 19],
      ['2019 - 2020', 35, 1, 0, 2, 1, 0, 0, 4, 27],
      ['2018 - 2019', 46, 0, 1, 1, 2, 0, 0, 2, 40],
      ['2017 - 2018', 47, 0, 1, 3, 0, 0, 1, 0, 42],
      ['Total', 229, 28, 15, 21, 19, 4, 1, 7, 134],
    ]
    await checkTableStats(page, tableContents, 'study-programme-progress')
  })

  test('Progress section', async ({ page }) => {
    const barChart = page.getByTestId('programme-progress-bar-chart-section')
    await expect(barChart.getByText('Less than 30 credits')).toBeVisible()
    await expect(barChart.getByText('30–60 credits')).toBeVisible()
    await expect(barChart.getByText('At least 180 credits')).toBeVisible()
    await expect(barChart.getByText('58.5%')).toBeVisible() // The percentage for total graduated, to check that the graph renders

    await page.getByTestId('programme-progress-bar-chart-section').getByText('58.5%').hover()
    await expect(page.getByText('Graduated (bachelor): 134')).toBeVisible()
  })

  test.describe('Average graduation times section', () => {
    test('Shows correct data for all years and one year', { tag: '@requires-ci' }, async ({ page }) => {
      // NOTE: This test could be flaky. Many nth and first/last used
      await expect(page.getByTestId('unset-graduation-times-section').getByText('2019 - 2020')).toBeVisible()
      await page.getByTestId('unset-graduation-times-section').getByText('21', { exact: true }).hover()
      await expect(page.getByText('On time: 21')).toBeVisible()

      await expect(
        page
          .getByTestId('unset-graduation-times-section')
          .getByText('Click any bar on the chart to open a study track level breakdown for that year')
      ).toBeVisible()
      await page.getByTestId('unset-graduation-times-section').getByText('15', { exact: true }).nth(1).click() // Skip legend
      await expect(
        page
          .getByTestId('unset-graduation-times-section')
          .getByText('Click any bar on the chart to open a study track level breakdown for that year')
      ).not.toBeVisible()

      await expect(page.getByText('Year 2020 - 2021 by start year')).toBeVisible()
      await expect(page.getByText('MAT-MAT')).toBeVisible()

      await page.getByTestId('unsetBreakdownBarChartFaculty').getByText('9', { exact: true }).hover()
      await expect(page.getByText('Matematiikka')).toBeVisible()
      await expect(page.getByText('MAT-MAT').last()).toBeVisible()
      await expect(page.getByText('On time: 9')).toBeVisible()
    })

    test('Shows correct average', { tag: '@requires-ci' }, async ({ page }) => {
      await page.getByTestId('select-average').click()
      const section = page.getByTestId('average-graduation-times-section')

      await expect(section.getByText('2020 - 2021')).toBeVisible()
      await section.getByText('19 graduated').hover()

      await expect(page.getByText('From class of 2020 - 2021, 19/30 students have graduated')).toBeVisible()
      await expect(page.getByText('average study time: 5.79 semesters')).toBeVisible()
      await expect(page.getByText('15 graduated on time')).toBeVisible()
      await expect(page.getByText('3 graduated max year overtime')).toBeVisible()
      await expect(page.getByText('1 graduated over year late')).toBeVisible()
    })
  })

  test.describe('Study track can be changed', () => {
    test.beforeEach(async ({ page }) => {
      // page.waitForTimeout('@stQuery')
      await expect(page.getByText('All students of the programme')).toBeVisible()
      await page.getByTestId('study-track-select').click()
      await expect(page.getByText('Ekonometria')).toBeVisible()
      await expect(page.getByText('Tietojenkäsittelyteoria')).toBeVisible()
      await expect(page.getByText('Tilastotiede')).toBeVisible()
      await page.getByText('Matematiikka').click()
    })

    test('Students of the study track are shown correctly', async ({ page }) => {
      await expect(
        page
          .getByTestId('study-track-overview-section')
          .getByText('Students of the study track MAT-MAT by starting year')
      ).toBeVisible()
      const tableContents = [
        // [Year, All, Started studying, Present, Absent, Passive, Graduated, Cancelled, Has recent attainment, Close to graduation, Men, Women, Other/Unknown, Finland, Other]
        ['2022 - 2023', 3, 3, 0, 0, 1, 2, 1, 0, 0, 2, 1, 0, 3, 0],
        ['2021 - 2022', 4, 1, 0, 0, 1, 3, 0, 0, 0, 3, 1, 0, 4, 0],
        ['2020 - 2021', 13, 10, 0, 0, 1, 12, 0, 0, 0, 7, 6, 0, 12, 3],
        ['2019 - 2020', 17, 14, 0, 0, 0, 17, 0, 0, 0, 10, 7, 0, 17, 1],
        ['2018 - 2019', 24, 21, 0, 0, 2, 22, 1, 0, 0, 11, 13, 0, 24, 0],
        ['2017 - 2018', 28, 24, 0, 0, 1, 27, 1, 0, 0, 15, 13, 0, 28, 0],
        ['Total', 89, 73, 0, 0, 6, 83, 3, 0, 0, 48, 41, 0, 88, 4],
      ]
      await checkTableStats(page, tableContents, 'study-tracks-and-class-statistics')
    })

    test('Links to class statistics page with study track info included work', async ({ page }) => {
      await page.getByTestId('2020-population-link-button').click()
      await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
      await expect(page.getByText('Studytrack MAT-MAT')).toBeVisible()
      await expect(page.getByText('Class of 2020 - 2021, 30 students')).toBeVisible()
      await expect(page.getByText('Showing 10 out of 30 students')).toBeVisible()
    })

    // FIXME: This feature was implemented. The data is no-good, so maybe reimplement this when it's clean.
    test.fixme('Info message about missing progress stats is displayed', async ({ page }) => {
      await expect(page.getByText('Progress of students of the study track MAT-MAT by starting year')).toBeVisible()
      await expect(
        page.getByText('Progress data is currently only available for all students of the degree programme.')
      ).toBeVisible()
    })
  })
})
