import { expect } from '@playwright/test'
import { init } from '../support/commands'
import { test } from '../support/fixtures'

test.describe('Degree courses tab', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
    await page.getByTestId('DegreeCoursesTab').click()
  })

  test.describe('Curriculum section', () => {
    test('is shown in both settings tabs', async ({ page }) => {
      for (const tab of ['criteria', 'visibility']) {
        await page.getByTestId(`${tab}-tab`).click()
        const panel = page.getByTestId(`${tab}-panel`)
        await expect(panel.getByTestId('curriculum-section')).toBeVisible()
        await expect(panel.getByText('Select curriculum to edit:')).toBeVisible()
        await expect(panel.getByTestId('curriculum-picker').getByText('2023–2026')).toBeVisible()
      }
    })
    test.skip('can be changed', () => {
      return
    })
  })

  test.describe('Credit criteria section', () => {
    test('info box opens', async ({ page }) => {
      await expect(page.getByTestId('credit-criteria-section')).toBeVisible()
      await page.getByTestId('credit-criteria-info-box-button').click()
      await expect(page.getByTestId('credit-criteria-info-box-content').getByText('Tässä asetetut')).toBeVisible()
    })

    test.skip('changing the credit criteria works', () => {
      // TODO: Test using the inputs
      // TODO: Button status
      // TODO: Test "previously set to _" text changing when saving
    })
  })

  test('degree course table is shown in both settings tabs', async ({ page }) => {
    await expect(page.getByTestId('criteria-panel').getByTestId('degree-course-table')).toBeVisible()
    await page.getByTestId('visibility-tab').click()
    await expect(page.getByTestId('visibility-panel').getByTestId('degree-course-table')).toBeVisible()
    // TODO: Test clicking the arrow buttons
    // TODO: Test toggling visibility for MODULES and COURSES
    // TODO: Test changing criterion labels
  })
})
