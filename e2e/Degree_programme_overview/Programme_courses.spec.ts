import { expect } from '@playwright/test'
import { init } from '../support/commands'
import { test } from '../support/fixtures'

test.describe('Programme courses tab', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
    await page.getByTestId('ProgrammeCoursesTab').click()
    await expect(page.getByTestId('by-credit-type-section')).toBeVisible()
    await expect(page.getByTestId('by-credit-type-tab')).toBeVisible()
    await expect(page.getByTestId('by-semester-tab')).toBeVisible()
  })

  test.describe('By credit type tab', () => {
    test.beforeEach(async ({ page }) => {
      await expect(page.getByText('Programme courses by credit type')).toBeVisible()
      await expect(page.getByText('Loading content')).not.toBeVisible()
      await page.getByText('Total students').click()
    })

    test('shows correct data', async ({ page }) => {
      await expect(
        page
          .locator('tbody')
          .locator('tr')
          .filter({ hasText: 'Johdatus yliopistomatematiikkaan', hasNotText: 'Avoin yo' })
          .locator('td')
      ).toHaveText(
        ['Course', 'MAT11001', 'Johdatus yliopistomatematiikkaan', 272, 253, 19, 240, 0, 4, 0, 0, 0, 1, 9].map(n =>
          n.toString()
        )
      )
      await expect(
        page.locator('tbody').locator('tr').filter({ hasText: 'Raja-arvot', hasNotText: 'Avoin yo' }).locator('td')
      ).toHaveText(['Course', 'MAT11003', 'Raja-arvot', 270, 249, 21, 237, 0, 4, 0, 0, 0, 1, 8].map(n => n.toString()))
      await expect(
        page
          .locator('tbody')
          .locator('tr')
          .filter({ hasText: 'Differentiaalilaskenta', hasNotText: 'Avoin yo' })
          .locator('td')
      ).toHaveText(
        ['Course', 'MAT11004', 'Differentiaalilaskenta', 262, 248, 14, 230, 0, 4, 0, 0, 0, 1, 14].map(n => n.toString())
      )
    })

    test('toggling the year type updates the data', async ({ page }) => {
      await page.getByTestId('year-toggle').click()

      await expect(
        page
          .locator('tbody')
          .locator('tr')
          .filter({ hasText: 'Johdatus yliopistomatematiikkaan', hasNotText: 'Avoin yo' })
          .locator('td')
      ).toHaveText(
        ['Course', 'MAT11001', 'Johdatus yliopistomatematiikkaan', 278, 259, 19, 240, 0, 4, 0, 0, 0, 1, 15].map(n =>
          n.toString()
        )
      )
      await expect(
        page.locator('tbody').locator('tr').filter({ hasText: 'Raja-arvot', hasNotText: 'Avoin yo' }).locator('td')
      ).toHaveText(['Course', 'MAT11003', 'Raja-arvot', 274, 253, 21, 237, 0, 4, 0, 0, 0, 1, 12].map(n => n.toString()))
      await expect(
        page
          .locator('tbody')
          .locator('tr')
          .filter({ hasText: 'Differentiaalilaskenta', hasNotText: 'Avoin yo' })
          .locator('td')
      ).toHaveText(
        ['Course', 'MAT11004', 'Differentiaalilaskenta', 264, 250, 14, 230, 0, 4, 0, 0, 0, 1, 16].map(n => n.toString())
      )
    })

    test('selecting a time range updates the data', async ({ page }) => {
      await page.getByTestId('from-year-select').click()
      await page.getByTestId('from-year-select-option-2020').click()
      await page.getByTestId('to-year-select').click()
      await page.getByTestId('to-year-select-option-2021').click()

      await expect(
        page
          .locator('tbody')
          .locator('tr')
          .filter({ hasText: 'Vektorianalyysi I', hasNotText: 'Avoin yo' })
          .filter({ hasNotText: 'Vektorianalyysi II' })
          .locator('td')
      ).toHaveText(
        ['Course', 'MAT21003', 'Vektorianalyysi I', 104, 97, 7, 89, 0, 1, 0, 0, 0, 0, 10].map(n => n.toString())
      )
      await expect(
        page.locator('tbody').locator('tr').filter({ hasText: 'Sarjat', hasNotText: 'Avoin yo' }).locator('td')
      ).toHaveText(['Course', 'MAT21002', 'Sarjat', 83, 77, 6, 70, 0, 1, 0, 0, 0, 0, 7].map(n => n.toString()))
      await expect(
        page.locator('tbody').locator('tr').filter({ hasText: 'Raja-arvot', hasNotText: 'Avoin yo' }).locator('td')
      ).toHaveText(['Course', 'MAT11003', 'Raja-arvot', 80, 73, 7, 69, 0, 2, 0, 0, 0, 1, 1].map(n => n.toString()))
    })

    test('toggling between students and credits changes the columns', async ({ page }) => {
      const headers = page.getByRole('columnheader')
      await expect(headers).toHaveCount(17)
      await expect(headers).toHaveText([
        'Type',
        'Code',
        'Name',
        'Total students',
        'Breakdown of total',
        'Breakdown of passed',
        'Not included in total or passed',
        'Passed',
        'Not completed',
        'Degree students',
        'Open university students (with hetu)',
        'Open university students (without hetu)',
        'Exchange students',
        'Other university students',
        'Separate studies',
        'Other students',
        'Students with transferred credits',
      ])

      await page.getByTestId('show-credits-students-toggle').click()
      await expect(headers).toHaveCount(13)
      await expect(headers).toHaveText([
        'Type',
        'Code',
        'Name',
        'Total credits',
        'Credits produced by',
        'Transferred credits',
        'Degree students',
        'Open university (hetu)',
        'Open university (no hetu)',
        'Exchange students',
        'Other universities',
        'Separate studies',
        'Other',
      ])
    })
  })

  test.describe('By semester tab', () => {
    test.beforeEach(async ({ page }) => {
      await page.getByTestId('by-semester-tab').click()
    })

    // TODO: Implement proper tests
    test('opens', async ({ page }) => {
      await expect(page.getByText('Programme courses by semester')).toBeVisible()
      await expect(page.getByText('From')).toBeVisible()
      await expect(page.getByText('Until')).toBeVisible()
    })
  })
})
