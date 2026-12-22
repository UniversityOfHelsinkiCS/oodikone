import { expect, test, type Page } from '@playwright/test'
import { init } from '../support/commands'
import { checkFilteredStudentCount, selectDropdownOption } from './helper'

const setRange = async (page: Page, filter: string, min: number, max: number, expected: number) => {
  const card = page.getByTestId(`${filter}-filter-card`)
  await card.getByTestId('FilterRangeStart').locator('input').fill(String(min))
  await card.getByTestId('FilterRangeEnd').locator('input').fill(String(max))
  await checkFilteredStudentCount(page, expected)
}

const addCourseFilter = async (page: Page, name: string) => {
  await page.getByTestId('courseFilter-selector').getByRole('combobox').fill(name)
  await page.getByRole('option', { name, exact: true }).click()
}

const selectProgrammeFilterMode = async (page: Page, mode: string) => {
  await page.getByTestId('programmeFilter-mode-selector').click()
  await page.getByRole('option', { name: new RegExp(`^${mode}`) }).click()
  await expect(page.getByRole('listbox')).toBeHidden()
}

test.describe('Custom Population Statistics', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/custompopulation')
    const students = ['433237', '457144', '458090', '465136', '474270', '479440', '470391', '474789']
    await page.getByTestId('student-number-input').getByRole('textbox').pressSequentially(students.join('\n'))
    await page.getByTestId('search-button').click()
    await expect(page.getByText('Credit accumulation')).toBeVisible()
  })

  test('Age filter works', async ({ page }) => {
    await page.getByTestId('ageFilter-header').click()
    await setRange(page, 'ageFilter', 24, 28, 4)
  })

  test('Programme filter works and defaults to "Active Study Right"', async ({ page }) => {
    await page.getByTestId('programmeFilter-header').click()

    await expect(page.getByTestId('programmeFilter-mode-selector').getByRole('combobox')).toHaveText(
      'Active Study Right'
    )
    await selectDropdownOption(page, 'programmeFilter', 'Matemaattisten tieteiden kandiohjelma')
    await checkFilteredStudentCount(page, 5)
  })

  test('Gender filter works', async ({ page }) => {
    for (const [value, count] of [
      ['Female (5)', 5],
      ['Male (3)', 3],
      ['Other (0)', 0],
      ['Unknown (0)', 0],
    ] as const) {
      await selectDropdownOption(page, 'genderFilter', value)
      await checkFilteredStudentCount(page, count)
      await page.getByTestId('genderFilter-clear').click()
    }
  })

  test('Starting year filter works', async ({ page }) => {
    await selectDropdownOption(page, 'startYearAtUniFilter', 0)
    await checkFilteredStudentCount(page, 2)
  })

  test('Courses filter requires every selected course', async ({ page }) => {
    await page.getByTestId('courseFilter-header').click()

    await addCourseFilter(page, 'MAT11005 - Integraalilaskenta')
    await checkFilteredStudentCount(page, 7)
    await addCourseFilter(page, 'MAT21012 - Differentiaaliyhtälöt I')
    await checkFilteredStudentCount(page, 5)

    await page.getByTestId('courseFilter-clear').click()
    await checkFilteredStudentCount(page, 8)

    await addCourseFilter(page, 'MAT11005 - Integraalilaskenta')
    await addCourseFilter(page, 'MAT11006 - Calculus IA: Limits and differentiation')
    await checkFilteredStudentCount(page, 0)
  })

  test('Programme filter follows the selected mode', async ({ page }) => {
    await page.getByTestId('programmeFilter-header').click()
    await page.getByTestId('programmeFilter-selector').click()
    await expect(page.getByRole('option', { name: 'Geotieteiden kandiohjelma' })).toBeHidden()
    await page.keyboard.press('Escape')

    await selectProgrammeFilterMode(page, 'Past or Present')
    await selectDropdownOption(page, 'programmeFilter', 'Geotieteiden kandiohjelma')
    await checkFilteredStudentCount(page, 1)

    await selectProgrammeFilterMode(page, 'Active Study Right')
    await checkFilteredStudentCount(page, 0)
  })

  test('Courses filter works', async ({ page }) => {
    const filter = page.getByTestId('courseFilter-header')
    await filter.click()
    await page.getByRole('combobox').fill('MAT11005 - Integraalilaskenta')
    await page.getByRole('option', { name: 'MAT11005 - Integraalilaskenta' }).click()
    await checkFilteredStudentCount(page, 7)
    // MAT11005 = hy-CU-117375607
    await page.getByTestId('courseFilter-hy-CU-117375607-selector').click()
    await page.getByRole('option', { name: 'Passed' }).click()
    await checkFilteredStudentCount(page, 6)
  })
})
