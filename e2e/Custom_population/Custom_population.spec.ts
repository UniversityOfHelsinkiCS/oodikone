import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import {
  students1,
  students2,
  nonExistentStudentNumbers,
  fillForm,
  search,
  searchFor,
  hasLanded,
  containsAmountOfStudents,
  containsSpecificStudents,
  checkRightsNotification,
  fillName,
  selectSavedPopulation,
  save,
  deleteAllSearches,
} from './helper'

test.describe('Custom population tests', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/custompopulation')
    await expect(page).toHaveURL(/\/custompopulation/)
    await expect(page.getByRole('heading', { name: 'Custom population', exact: true })).toBeVisible()
  })

  test.afterAll(async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await init(page, '/custompopulation')
    await deleteAllSearches(page)
    await context.close()
  })

  test.describe('Custom population searching', () => {
    test('Finds a proper population', async ({ page }) => {
      await searchFor(page, students1, '\n')
      await hasLanded(page)
      // The population is not persisted, so its panels can't be linked
      await expect(page.locator('[data-cy$="-copy-link-button"]')).toHaveCount(0)
      await containsAmountOfStudents(page, students1.length)
      await containsSpecificStudents(page, students1)
    })

    test("Doesn't return non-existing students", async ({ page }) => {
      await searchFor(page, [...students1, ...nonExistentStudentNumbers], ' ')
      await hasLanded(page)
      await containsAmountOfStudents(page, students1.length)
      await containsSpecificStudents(page, students1)
      await checkRightsNotification(page, nonExistentStudentNumbers)
    })

    test("Doesn't find empty custom population", async ({ page }) => {
      await searchFor(page, nonExistentStudentNumbers, ',')
      await checkRightsNotification(page, nonExistentStudentNumbers)
      await expect(page.getByText('Credit accumulation')).not.toBeVisible()
      await expect(page.getByText('Programme distribution')).not.toBeVisible()
      await expect(page.getByText('Courses of population')).not.toBeVisible()
      await expect(page.getByRole('button', { name: 'Back to search form' })).toBeVisible()
    })

    test("Doesn't return students user has no right to", async ({ page }) => {
      const studentsForEduBachStudents = ['014990067', '013069465', '014853890']
      await searchFor(page, studentsForEduBachStudents, ';;')
      await checkRightsNotification(page, studentsForEduBachStudents)
      await expect(page.getByText('Credit accumulation')).not.toBeVisible()
      await expect(page.getByText('Programme distribution')).not.toBeVisible()
      await expect(page.getByText('Courses of population')).not.toBeVisible()
      await expect(page.getByRole('button', { name: 'Back to search form' })).toBeVisible()
    })
  })

  test.describe('Custom population by programme', () => {
    test('Finds students of programmes matching a prefix', async ({ page }) => {
      await page.getByTestId('search-mode').click()
      await expect(page.getByTestId('search-button')).toBeDisabled()

      await page.getByTestId('custom-population-programme-prefix-input').getByRole('textbox').fill('KH50')
      await page.getByTestId('custom-population-add-by-prefix-button').click()
      await expect(page.getByText('KH50_001')).toBeVisible()

      await page.getByTestId('population-year-selector').click()
      await page.getByText('2020 - 2021').click()

      await page.getByTestId('search-button').click()
      await expect(page.getByText('Credit accumulation')).toBeVisible()
      await expect(page.getByText('Courses of population')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Back to search form' })).toBeVisible()
    })
  })

  test.describe('Custom population search saving', () => {
    test('Saves a custom population search', async ({ page }) => {
      const name = await fillName(page)
      await fillForm(page, students1, ',\n')
      await save(page, name)

      await selectSavedPopulation(page, name)
      await search(page)
      await expect(page.getByText(`Custom population: ${name}`)).toBeVisible()
      await containsAmountOfStudents(page, students1.length)
      await containsSpecificStudents(page, students1)

      await page.goto('/custompopulation')
      await expect(page.getByRole('heading', { name: 'Custom population', exact: true })).toBeVisible()
      await selectSavedPopulation(page, name)
      await search(page)
      await expect(page.getByText(`Custom population: ${name}`)).toBeVisible()
      await containsAmountOfStudents(page, students1.length)
      await containsSpecificStudents(page, students1)
    })

    test('Updates a custom population search', async ({ page }) => {
      const name = await fillName(page)
      await fillForm(page, students1, ' ')
      await save(page, name)

      await selectSavedPopulation(page, name)
      await search(page)
      await expect(page.getByText(`Custom population: ${name}`)).toBeVisible()
      await containsAmountOfStudents(page, students1.length)
      await containsSpecificStudents(page, students1)
      await page.getByRole('button', { name: 'Back to search form' }).click()
      await selectSavedPopulation(page, name)
      await fillForm(page, ['\n', ...students2], ', ')
      await save(page, name)

      await page.goto('/custompopulation')
      await expect(page.getByRole('heading', { name: 'Custom population', exact: true })).toBeVisible()
      await selectSavedPopulation(page, name)
      await search(page)
      await expect(page.getByText(`Custom population: ${name}`)).toBeVisible()
      await containsAmountOfStudents(page, students1.length + students2.length)
      await containsSpecificStudents(page, [...students1, ...students2])
    })
  })
})
