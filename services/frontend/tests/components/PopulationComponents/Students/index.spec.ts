import { test, expect } from '../../../fixtures'

test.describe('PopulationStudents', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/populationstatistics/studyprogrammes', route =>
      route.fulfill({ json: { filteredProgrammes: {}, allProgrammes: {} } })
    )
  })

  test('shows the Progress tab for a single year of a bachelor programme', async ({ mount }) => {
    const component = await mount('components/PopulationComponents/Students/PopulationStudents/BachelorSingleYear')

    await expect(component.getByRole('tab')).toHaveText(['General', 'Courses', 'Modules', 'Tags', 'Progress'])
  })

  test('hides the Progress tab when multiple years are selected', async ({ mount }) => {
    const component = await mount('components/PopulationComponents/Students/PopulationStudents/BachelorMultipleYears')

    await expect(component.getByRole('tab')).toHaveText(['General', 'Courses', 'Modules', 'Tags'])
  })

  test('hides the Progress tab for a non-bachelor programme', async ({ mount }) => {
    const component = await mount('components/PopulationComponents/Students/PopulationStudents/MasterSingleYear')

    await expect(component.getByRole('tab')).toHaveText(['General', 'Courses', 'Modules', 'Tags'])
  })
})
