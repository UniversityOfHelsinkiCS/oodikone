import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020 } from './helper'

test.describe('When using admin', () => {
  test('Student list checking works as intended', async ({ page }) => {
    await init(page, pathToMathBSc2020, 'admin')
    const existing = '433237'
    const nonExisting = '550004'
    await expect(page.getByText('Students (27)')).toBeVisible()
    await page.getByText('Students (27)').click()

    await expect(page.getByText(existing)).toBeVisible()
    await expect(page.getByText(nonExisting)).not.toBeVisible()

    await page.getByRole('button', { name: 'Check student numbers' }).click()
    await expect(page.getByText('Check for student numbers')).toBeVisible()
    await page.getByTestId('check-student-numbers').getByRole('textbox').fill(`${existing}\n${nonExisting}`)
    await page.getByRole('button', { name: 'Check students' }).click()

    const results = page.locator('#checkstudentsresults')
    await results.getByTestId('found-title').click()
    await expect(results.getByTestId('found-data').getByText(existing)).toBeVisible()

    await results.getByTestId('not-found-title').click()
    await expect(results.getByTestId('not-found-data').getByText(nonExisting)).toBeVisible()

    await results.getByTestId('not-searched-title').click()
    await expect(results.getByTestId('not-searched-data').getByText('457144')).toBeVisible()

    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByText('Student numbers in list and in Sisu')).not.toBeVisible()
  })
})
