import { expect, test } from '@playwright/test'
import { openFaculty } from './helper'

test.describe('Graduation times tab', () => {
  test.beforeEach(async ({ page }) => {
    await openFaculty(page)
    await page.getByText('Graduation times', { exact: true }).click()
  })

  test('shows graphs for all degree levels', async ({ page }) => {
    await expect(page.getByTestId('bachelor-graduation-times-section')).toBeVisible()
    await expect(page.getByTestId('master-graduation-times-section')).toBeVisible()
    await expect(page.getByTestId('doctor-graduation-times-section')).toBeVisible()
  })
})
