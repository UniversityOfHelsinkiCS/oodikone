import { test, expect } from '../../../fixtures'
import type { Page } from '@playwright/test'

const expectTable = async (page: Page, type: string, size: number, values: string[]) => {
  const table = page.getByTestId(`statistics-table-${type}`)
  await expect(table.getByTestId('credit-stats-population-size')).toHaveText(`(n = ${size})`)
  await expect(table.locator('tbody tr')).toHaveText(
    ['Total credits', 'Average', 'Median', 'Standard deviation', 'Minimum', 'Maximum'].map(
      (row, index) => `${row}${values[index]}`
    )
  )
}

test.describe('StatisticsTab', () => {
  test('calculates credit statistics for the whole population', async ({ mount, page }) => {
    await mount('components/PopulationComponents/CreditGainStats/StatisticsTab/WholePopulation')

    await expectTable(page, 'All students of the population', 5, ['810.00', '162.00', '150.00', '83.52', '60', '300'])
  })

  test('groups the statistics by admission type', async ({ mount, page }) => {
    await mount('components/PopulationComponents/CreditGainStats/StatisticsTab/WholePopulation')

    await expect(page.getByText('By admission type')).toBeVisible()
    await expectTable(page, 'Todistusvalinta', 2, ['210.00', '105.00', '105.00', '45.00', '60', '150'])
    await expectTable(page, 'Muu', 1, ['200.00', '200.00', '200.00', '0.00', '200', '200'])
    await expectTable(page, 'Avoin väylä', 1, ['300.00', '300.00', '300.00', '0.00', '300', '300'])
    await expectTable(page, 'Ei valintatapaa', 1, ['100.00', '100.00', '100.00', '0.00', '100', '100'])
    await expect(page.getByTestId('statistics-table-Valintakoe')).toHaveCount(0)
  })

  test('does not group when no student has an admission type', async ({ mount, page }) => {
    await mount('components/PopulationComponents/CreditGainStats/StatisticsTab/WithoutAdmissionTypes')

    await expectTable(page, 'All students of the population', 2, ['30.00', '15.00', '15.00', '5.00', '10', '20'])
    await expect(page.getByText('By admission type')).toHaveCount(0)
    await expect(page.getByTestId(/^statistics-table-/)).toHaveCount(1)
  })

  test('renders nothing for an empty population', async ({ mount, page }) => {
    await mount('components/PopulationComponents/CreditGainStats/StatisticsTab/EmptyPopulation')

    await expect(page.getByTestId(/^statistics-table-/)).toHaveCount(0)
  })
})
