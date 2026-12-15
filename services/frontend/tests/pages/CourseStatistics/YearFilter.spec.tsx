import { test, expect } from '@playwright/experimental-ct-react'

import { YearFilterWrapper } from './Wrappers'

const years = [2016, 2017, 2018, 2019, 2020].map(year => ({
  key: year,
  text: `${year}-${year + 1}`,
  value: year,
}))

const from = '[data-cy="FromYearSelector"]'
const to = '[data-cy="ToYearSelector"]'
const fromOptions = '[data-cy^="FromYearSelectorOption"]'
const toOptions = '[data-cy^="ToYearSelectorOption"]'

test.describe('YearFilter', () => {
  test('shows the selected range', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2020} years={years} />)

    await expect(page.locator(from).getByRole('combobox')).toHaveText('2016-2017')
    await expect(page.locator(to).getByRole('combobox')).toHaveText('2020-2021')
  })

  test('offers only start years up to the end year', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2018} years={years} />)

    await page.locator(from).click()
    await expect(page.locator(fromOptions)).toHaveText(['2016-2017', '2017-2018', '2018-2019'])
    await expect(page.locator('[data-cy="FromYearSelectorOption2016-2017"]')).toHaveAttribute('aria-selected', 'true')
  })

  test('offers only end years from the start year on', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2018} initialToYear={2020} years={years} />)

    await page.locator(to).click()
    await expect(page.locator(toOptions)).toHaveText(['2018-2019', '2019-2020', '2020-2021'])
  })

  test('narrows the other list when the range changes', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2020} years={years} />)

    await page.locator(to).click()
    await page.locator('[data-cy="ToYearSelectorOption2018-2019"]').click()
    await expect(page.locator(to).getByRole('combobox')).toHaveText('2018-2019')

    await page.locator(from).click()
    await expect(page.locator(fromOptions)).toHaveCount(3)
    await page.locator('[data-cy="FromYearSelectorOption2017-2018"]').click()

    await page.locator(to).click()
    await expect(page.locator(toOptions)).toHaveText(['2017-2018', '2018-2019', '2019-2020', '2020-2021'])
    await expect(page.locator('[data-cy="ToYearSelectorOption2018-2019"]')).toHaveAttribute('aria-selected', 'true')
  })

  test('leaves a year outside the list unselected', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2010} initialToYear={2030} years={years} />)

    await expect(page.locator(from).getByRole('combobox')).not.toContainText('20')
    await expect(page.locator(to).getByRole('combobox')).not.toContainText('20')
  })
})
