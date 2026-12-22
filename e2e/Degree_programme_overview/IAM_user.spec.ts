import { expect } from '@playwright/test'
import { init } from '../support/commands'
import { test } from '../support/fixtures'

test.describe('IAM user', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme', 'onlyiamrights')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
  })

  test.skip('year selector', () => {
    // TODO: Implement this test
    // Things to test:
    // - Clicking the button works
    // - Selecting a study track works
    // - The button is disabled if only one year is selected
    // - The slider is not visible if the user does not have correct programme rights
  })

  test('can access programme and correct tabs are visible', async ({ page }) => {
    await expect(page.getByText('Basic information')).toBeVisible()
    await expect(page.getByText('Study tracks and class statistics')).toBeVisible()
    await expect(page.getByText('Update statistics')).not.toBeVisible()
    await expect(page.getByText('Degree courses')).not.toBeVisible()
  })

  test('can access basic information', async ({ page }) => {
    await page.getByTestId('BasicInformationTab').click()
    await expect(page.getByTestId('students-of-the-study-programme-section')).toBeVisible()
    await expect(page.getByTestId('credits-produced-by-the-study-programme-section')).toBeVisible()
    await expect(page.getByTestId('graduated-and-thesis-writers-of-the-programme-section')).toBeVisible()
    await expect(page.getByTestId('average-graduation-times-section')).toBeVisible()
    await expect(page.getByTestId('programmes-before-or-after-section')).toBeVisible()
  })

  test('can access study tracks', async ({ page }) => {
    await page.getByTestId('StudyTracksAndClassStatisticsTab').click()
    await expect(page.getByTestId('study-track-overview-section')).toBeVisible()
    await expect(page.getByTestId('progress-of-students-section')).toBeVisible()
    await expect(page.getByTestId('average-graduation-times-section')).toBeVisible()
  })

  test("doesn't see other tabs", async ({ page }) => {
    await expect(page.getByTestId('DegreeCoursesTab')).not.toBeVisible()
    await expect(page.getByTestId('TagsTab')).not.toBeVisible()
    await expect(page.getByTestId('UpdateStatisticsTab')).not.toBeVisible()
  })
})
