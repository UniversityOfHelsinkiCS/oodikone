import { test, expect } from '../../fixtures'

import { YearFilterWrapper } from './Wrappers'

const years = [2016, 2017, 2018, 2019, 2020].map(year => ({
  key: year,
  text: `${year}-${year + 1}`,
  value: year,
}))

const from = 'FromYearSelector'
const to = 'ToYearSelector'
const fromOptions = /^FromYearSelectorOption/
const toOptions = /^ToYearSelectorOption/

test.describe('YearFilter', () => {
  test('shows the selected range', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2020} years={years} />)

    await expect(page.getByTestId(from).getByRole('combobox')).toHaveText('2016-2017')
    await expect(page.getByTestId(to).getByRole('combobox')).toHaveText('2020-2021')
  })

  test('offers only start years up to the end year', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2018} years={years} />)

    await page.getByTestId(from).click()
    await expect(page.getByTestId(fromOptions)).toHaveText(['2016-2017', '2017-2018', '2018-2019'])
    await expect(page.getByTestId('FromYearSelectorOption2016-2017')).toHaveAttribute('aria-selected', 'true')
  })

  test('offers only end years from the start year on', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2018} initialToYear={2020} years={years} />)

    await page.getByTestId(to).click()
    await expect(page.getByTestId(toOptions)).toHaveText(['2018-2019', '2019-2020', '2020-2021'])
  })

  test('narrows the other list when the range changes', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2016} initialToYear={2020} years={years} />)

    await page.getByTestId(to).click()
    await page.getByTestId('ToYearSelectorOption2018-2019').click()
    await expect(page.getByTestId(to).getByRole('combobox')).toHaveText('2018-2019')

    await page.getByTestId(from).click()
    await expect(page.getByTestId(fromOptions)).toHaveCount(3)
    await page.getByTestId('FromYearSelectorOption2017-2018').click()

    await page.getByTestId(to).click()
    await expect(page.getByTestId(toOptions)).toHaveText(['2017-2018', '2018-2019', '2019-2020', '2020-2021'])
    await expect(page.getByTestId('ToYearSelectorOption2018-2019')).toHaveAttribute('aria-selected', 'true')
  })

  test('leaves a year outside the list unselected', async ({ mount, page }) => {
    await mount(<YearFilterWrapper initialFromYear={2010} initialToYear={2030} years={years} />)

    await expect(page.getByTestId(from).getByRole('combobox')).not.toContainText('20')
    await expect(page.getByTestId(to).getByRole('combobox')).not.toContainText('20')
  })
})
