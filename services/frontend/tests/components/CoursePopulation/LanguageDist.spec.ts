import { test, expect } from '../../fixtures'

test.describe('CoursePopulationLanguageDist', () => {
  test('counts each student by the language of their first attainment with a language', async ({ mount, page }) => {
    await mount('components/CoursePopulation/LanguageDist/MixedLanguages')

    await expect(page.getByText('(n = 3)')).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveText(['finnish266.7%', 'english133.3%'])
  })

  test('shows an unknown language code as it is', async ({ mount, page }) => {
    await mount('components/CoursePopulation/LanguageDist/UnknownLanguageCode')

    await expect(page.locator('tbody tr')).toHaveText(['de1100.0%'])
  })

  test('says when no attainment has a language', async ({ mount, page }) => {
    await mount('components/CoursePopulation/LanguageDist/NoLanguages')

    await expect(page.getByText('No data available')).toBeVisible()
  })
})
