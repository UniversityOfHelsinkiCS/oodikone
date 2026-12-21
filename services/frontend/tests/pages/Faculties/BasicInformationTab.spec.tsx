import { test, expect } from '../../fixtures'

import { basicStats, creditStats, faculty, thesisStats } from './fixtures'
import { BasicInformationTabWrapper } from './Wrappers'

const isAcademicYear = (url: string) => new URL(url).searchParams.get('year_type') === 'ACADEMIC_YEAR'

const sections = [
  'students-of-the-faculty',
  'graduated-of-the-faculty',
  'thesis-writers-of-the-faculty',
  'credits-produced-by-the-faculty',
]

test.describe('Faculty basic information tab', () => {
  test.beforeEach(async ({ mount, page, router }) => {
    await page.clock.setSystemTime('2024-10-01')
    await router.route('**/api/populationstatistics/studyprogrammes', route => route.fulfill({ json: {} }))
    await router.route('**/api/faculties/*/basicstats*', route =>
      route.fulfill({ json: basicStats(isAcademicYear(route.request().url())) })
    )
    await router.route('**/api/faculties/*/thesisstats*', route =>
      route.fulfill({ json: thesisStats(isAcademicYear(route.request().url())) })
    )
    await router.route('**/api/faculties/*/creditstats*', route => route.fulfill({ json: creditStats }))
    await mount(<BasicInformationTabWrapper faculty={faculty} />)
  })

  test('info boxes contain the correct information', async ({ page }) => {
    const infoBoxes = [
      ['students-of-the-faculty', 'Taulukon luvut on'],
      ['graduated-of-the-faculty', 'Sisältää kyseisenä'],
      ['thesis-writers-of-the-faculty', 'Sisältää kyseisenä'],
      ['credits-produced-by-the-faculty', 'Sisältää opintopisteet'],
    ]

    for (const [cypress, text] of infoBoxes) {
      await page.getByTestId(`${cypress}-info-box-button`).click()
      await expect(page.getByTestId(`${cypress}-info-box-content`)).toContainText(text)
      await page.getByLabel('close-infobox').click()
    }
  })

  test('shows all graphs and tables', async ({ page }) => {
    for (const section of sections) {
      const graph = section.startsWith('credits') ? 'stacked-bar-chart' : 'line-graph'
      await expect(page.getByTestId(`${section}-${graph}-section`)).toBeVisible()
      await expect(page.getByTestId(`${section}-interactive-data-table`)).toBeVisible()
    }
  })

  test('year toggle switches between academic and calendar years', async ({ page }) => {
    const tables = sections.map(section => page.getByTestId(`${section}-interactive-data-table`))
    for (const table of tables) await expect(table).toContainText('2022 - 2023')

    await page.getByTestId('year-toggle').click()
    for (const table of tables) {
      await expect(table).toContainText('2022')
      await expect(table).not.toContainText('2022 - 2023')
    }
  })

  test('programme toggle shows the programmes info', async ({ page }) => {
    const programmesInfo = page.getByTestId('faculty-programmes-shown-info')
    await expect(programmesInfo).toBeHidden()
    await page.getByTestId('programme-toggle').click()
    await expect(programmesInfo).toBeVisible()
  })

  test('study rights toggle shows the special study rights info', async ({ page }) => {
    const specialsInfo = page.getByTestId('faculty-exclude-specials-info')
    await expect(specialsInfo).toBeHidden()
    await page.getByTestId('study-right-toggle').click()
    await expect(specialsInfo).toBeVisible()
  })
})
