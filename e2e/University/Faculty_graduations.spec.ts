import { expect, test } from '@playwright/test'
import { checkGraduationCharts, openUniversity } from './helper'

test.describe('Faculty graduations tab', () => {
  test.slow()

  test.beforeEach(async ({ page }) => {
    await openUniversity(page)
    await page.getByTestId('faculty-graduations-tab').click()
  })

  test.describe('Different modes work', () => {
    test('Breakdown', async ({ page }) => {
      await page.getByTestId('graduation-mode-selector').getByTestId('select-breakdown').click()
      await checkGraduationCharts(page, 'breakdown')
    })

    test('Median', async ({ page }) => {
      await page.getByTestId('graduation-mode-selector').getByTestId('select-median').click()
      await checkGraduationCharts(page, 'median')
    })

    test('Average', async ({ page }) => {
      await page.getByTestId('graduation-mode-selector').getByTestId('select-average').click()
      await checkGraduationCharts(page, 'average')
    })
  })

  test('info boxes contain correct information', async ({ page }) => {
    await page.getByTestId('average-graduation-times-info-box-button').click()
    await expect(page.getByTestId('average-graduation-times-info-box-content')).toContainText(
      'Opiskelijoiden keskimääräiset valmistumisajat'
    )
    await page.getByLabel('close-infobox').click()
  })
})
