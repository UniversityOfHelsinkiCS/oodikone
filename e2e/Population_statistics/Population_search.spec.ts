import { expect, Page, test } from '@playwright/test'
import { init } from '../support/commands'

const selectStudyProgramme = async (page: Page, programme: string) => {
  await expect(page.getByTestId('population-programme-selector').locator('input')).toHaveAttribute(
    'placeholder',
    'Select degree programme'
  )
  await page.getByTestId('population-programme-selector-parent').click()
  await page.getByTestId('population-programme-selector-parent').getByText(programme).click()
}

const selectStudyTrack = async (page: Page, studyTrack: string) => {
  await expect(page.getByTestId('population-studytrack-selector').locator('input')).toHaveAttribute(
    'placeholder',
    'Select study track'
  )
  await page.getByTestId('population-studytrack-selector-parent').click()
  await page.getByTestId('population-studytrack-selector-parent').getByText(studyTrack).click()
}

test.beforeEach(async ({ page }) => {
  await init(page, '/populations')
})

test.describe('Population search', () => {
  test('info box opens and closes', async ({ page }) => {
    await expect(page.getByTestId('PopulationSearch-info-box-content')).not.toBeVisible()
    await page.getByTestId('PopulationSearch-info-box-button').click()
    await expect(page.getByTestId('PopulationSearch-info-box-content')).toBeVisible()
    await expect(
      page.getByTestId('PopulationSearch-info-box-content').getByText('Koulutusohjelmakohtainen populaatioiden')
    ).toBeVisible()
    await page.getByLabel('close-infobox').click()
    await expect(page.getByTestId('PopulationSearch-info-box-content')).not.toBeVisible()
  })

  test('form enables search after selecting programme', async ({ page }) => {
    await expect(page.getByText('Search for class')).toBeVisible()
    await expect(page.getByText('See class')).toBeDisabled()

    await expect(page.getByTestId('population-studytrack-selector').locator('input')).toHaveAttribute(
      'placeholder',
      'No study tracks available'
    )

    await selectStudyProgramme(page, 'Matematiikan ja tilastotieteen maisteriohjelma')
    await expect(page.getByText('See class')).toBeEnabled()

    await selectStudyTrack(page, 'Matematiikka ja soveltava matematiikka')
    await expect(page.getByText('See class')).toBeEnabled()
  })

  test.describe('Shows correct class for programme', () => {
    test('without study tracks', async ({ page }) => {
      await selectStudyProgramme(page, 'Matematiikan ja tilastotieteen maisteriohjelma')

      // Select year 2020 - 2021
      const yearSelect = page.getByTestId('population-year-selector')
      await yearSelect.click()
      await page.getByText('2020 - 2021').click()

      await page.getByText('See class').click()
      await expect(page.getByText('Matematiikan ja tilastotieteen maisteriohjelma')).toBeVisible()
      await expect(page.getByText('Class of 2020 - 2021, 26 students')).toBeVisible()
      await expect(page.getByText('Showing 26 out of 26 students')).toBeVisible()

      await expect(page.getByText('Studytrack MAST-MSM')).not.toBeVisible()
    })

    test('with study tracks', async ({ page }) => {
      await selectStudyProgramme(page, 'Matematiikan ja tilastotieteen maisteriohjelma')

      // Select year 2020 - 2021
      const yearSelect = page.getByTestId('population-year-selector')
      await yearSelect.click()
      await page.getByText('2020 - 2021').click()

      await selectStudyTrack(page, 'Matematiikka ja soveltava matematiikka')

      await page.getByText('See class').click()
      await expect(page.getByText('Matematiikan ja tilastotieteen maisteriohjelma')).toBeVisible()
      await expect(page.getByText('Class of 2020 - 2021, 26 students')).toBeVisible()
      await expect(page.getByText('Showing 15 out of 26 students')).toBeVisible()

      await expect(page.getByText('Studytrack MAST-MSM')).toBeVisible()
    })
  })
})
