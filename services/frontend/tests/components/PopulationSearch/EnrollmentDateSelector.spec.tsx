import { test, expect } from '../../fixtures'

import { EnrollmentDateSelectorWrapper } from './EnrollmentDateSelectorWrapper'

const currentYear = new Date().getFullYear()

const selector = 'population-year-selector'
const decrement = 'population-year-decrement'
const increment = 'population-year-increment'

test.describe('EnrollmentDateSelector', () => {
  test('selects a year from the list', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2020} />)

    await expect(page.getByTestId(selector)).toHaveText('2020 - 2021')
    await page.getByTestId(selector).click()
    await page.getByRole('option', { name: '2018 - 2019' }).click()
    await expect(page.getByTestId(selector)).toHaveText('2018 - 2019')
  })

  test('lists academic years from the current year down to 2017', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2020} />)

    await page.getByTestId(selector).click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(currentYear - 2017 + 1)
    await expect(options.first()).toHaveText(`${currentYear} - ${currentYear + 1}`)
    await expect(options.last()).toHaveText('2017 - 2018')
  })

  test('steps the year with the arrow buttons', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2018} />)

    await page.getByTestId(decrement).click()
    await expect(page.getByTestId(selector)).toHaveText('2017 - 2018')
    await page.getByTestId(increment).click()
    await page.getByTestId(increment).click()
    await expect(page.getByTestId(selector)).toHaveText('2019 - 2020')
  })

  test('cannot go below 2017', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2017} />)

    await expect(page.getByTestId(decrement)).toBeDisabled()
    await expect(page.getByTestId(increment)).toBeEnabled()
  })

  test('cannot go past the current year', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={currentYear} />)

    await expect(page.getByTestId(increment)).toBeDisabled()
    await expect(page.getByTestId(decrement)).toBeEnabled()
  })
})
