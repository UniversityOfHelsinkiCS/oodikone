import { test, expect } from '@playwright/experimental-ct-react'

import { EnrollmentDateSelectorWrapper } from './EnrollmentDateSelectorWrapper'

const currentYear = new Date().getFullYear()

const selector = '[data-cy="population-year-selector"]'
const decrement = '[data-cy="population-year-decrement"]'
const increment = '[data-cy="population-year-increment"]'

test.describe('EnrollmentDateSelector', () => {
  test('selects a year from the list', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2020} />)

    await expect(page.locator(selector)).toHaveText('2020 - 2021')
    await page.locator(selector).click()
    await page.getByRole('option', { name: '2018 - 2019' }).click()
    await expect(page.locator(selector)).toHaveText('2018 - 2019')
  })

  test('lists academic years from the current year down to 2017', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2020} />)

    await page.locator(selector).click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(currentYear - 2017 + 1)
    await expect(options.first()).toHaveText(`${currentYear} - ${currentYear + 1}`)
    await expect(options.last()).toHaveText('2017 - 2018')
  })

  test('steps the year with the arrow buttons', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2018} />)

    await page.locator(decrement).click()
    await expect(page.locator(selector)).toHaveText('2017 - 2018')
    await page.locator(increment).click()
    await page.locator(increment).click()
    await expect(page.locator(selector)).toHaveText('2019 - 2020')
  })

  test('cannot go below 2017', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={2017} />)

    await expect(page.locator(decrement)).toBeDisabled()
    await expect(page.locator(increment)).toBeEnabled()
  })

  test('cannot go past the current year', async ({ mount, page }) => {
    await mount(<EnrollmentDateSelectorWrapper initialYear={currentYear} />)

    await expect(page.locator(increment)).toBeDisabled()
    await expect(page.locator(decrement)).toBeEnabled()
  })
})
