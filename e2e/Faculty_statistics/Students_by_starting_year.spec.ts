import { expect, test } from '@playwright/test'
import { openFaculty } from './helper'

test.use({ acceptDownloads: true })

test.describe('Students by starting year tab', () => {
  test.beforeEach(async ({ page }) => {
    await openFaculty(page)
    await page.getByText('Students by starting year', { exact: true }).click()
  })

  test('export button exists and works', async ({ page }) => {
    const exportButton = page.getByTestId('faculty-student-table-export-button')
    await expect(exportButton).toBeVisible()
    await expect(exportButton).toBeEnabled()
    await exportButton.click()
  })

  test.skip('export button downloads an Excel file', async ({ page }) => {
    // Firefox does not trigger playwright's download event when downloading a file
    const downloadPromise = page.waitForEvent('download')
    await page.getByTestId('faculty-student-table-export-button').click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^oodikone_H50_programme_stats_\d{4}-\d{2}-\d{2}\.xlsx$/)
  })
})
