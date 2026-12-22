import { expect, test } from '@playwright/test'
import { checkProgressBarCharts, checkProgressTables, openUniversity } from './helper'

test.describe('Faculty progress tab', () => {
  test.slow()

  test.beforeEach(async ({ page }) => {
    await openUniversity(page)
  })

  test('contains all the correct progress bar charts', async ({ page }) => {
    await checkProgressBarCharts(page)
  })

  test('contains all the correct progress tables', async ({ page }) => {
    await checkProgressTables(page)
  })

  test("'All study rights / Special study rights excluded' toggle works", async ({ page }) => {
    await page.getByTestId('study-right-toggle').click()
    await checkProgressBarCharts(page)
    await checkProgressTables(page)
  })

  test('info boxes contain correct information', async ({ page }) => {
    await page.getByTestId('faculty-progress-info-box-button').click()
    await expect(page.getByTestId('faculty-progress-info-box-content')).toContainText(
      'Yliopistoon kuuluvien eri tiedekunnissa'
    )
    await page.getByLabel('close-infobox').click()

    await page.getByTestId('faculty-bachelor-masters-progress-info-box-button').click()
    await expect(page.getByTestId('faculty-bachelor-masters-progress-info-box-content')).toContainText(
      'Aloitusvuosi on kandiohjelman'
    )
    await page.getByLabel('close-infobox').click()
  })
})
