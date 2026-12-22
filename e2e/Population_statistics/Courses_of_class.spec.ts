import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/populations')
})

test.describe('Courses of class', () => {
  test('Is displayed and link to individual course stats page works and has substitutions enabled', async ({
    page,
  }) => {
    await page.goto(pathToMathBSc2020)
    await page.getByText('Courses of class').click()
    await page.getByTestId('toggle-group-module-MAT110').click()

    await page.getByRole('row', { name: 'MAT11001' }).getByRole('link').click()
    await expect(page).toHaveURL(/.*coursestatistics.*/)
    await expect(page.getByText('MAT11001', { exact: true })).toBeVisible()
    await expect(page.getByText('AYMAT11001')).toBeVisible()
    await expect(page.getByText('57033', { exact: true })).toBeVisible()
    await expect(page.getByText('A57033')).toBeVisible()
  })

  test('Curriculum selection works', async ({ page }) => {
    await page.goto(pathToMathBSc2020)
    await page.getByText('Courses of class').click()

    await expect(page.getByTestId('curriculum-picker')).toContainText('2020–2023')
    await expect(page.getByTestId('toggle-group-module-MAT-tyo')).toBeVisible()

    await page.getByTestId('curriculum-picker').click()
    await page.getByText('2023–2026').click()
    await expect(page.getByTestId('toggle-group-module-MAT-tyo')).not.toBeVisible()
  })

  test('Courses data is changed when curriculum is changed', async ({ page }) => {
    await page.goto(pathToMathBSc2020)
    await page.getByText('Courses of class').click()

    const curriculumPicker = page.getByTestId('curriculum-picker')
    await expect(curriculumPicker.getByText('2020–2023')).toBeVisible()

    await expect(page.getByText('Students (27)')).toBeVisible()

    await expect(page.getByTestId('toggle-group-module-DIGI-k')).toBeVisible()
    await page.getByTestId('toggle-group-module-DIGI-k').click()

    await expect(page.getByText('DIGI-100')).toBeVisible()
    await expect(page.getByTestId('toggle-group-module-DIGI-k')).toBeVisible()

    await curriculumPicker.click()
    await page.getByText('2023–2026').click()

    await expect(page.getByTestId('toggle-group-module-DIGI-k')).toBeVisible()
    await expect(page.getByText('DIGI-100')).not.toBeVisible()
  })

  test('Courses data is changed when filtered students change', async ({ page }) => {
    await page.goto(pathToMathBSc2020)
    const filterCard = page.getByTestId('graduatedFromProgrammeFilter-filter-card')
    await filterCard.getByTestId('graduatedFromProgrammeFilter-header').click()

    await page.getByRole('radio', { name: 'Graduated', exact: true }).click()
    await expect(page.getByRole('radio', { name: 'Graduated', exact: true })).toBeChecked()
    await expect(page.getByText('Students (16)')).toBeVisible()
  })
})
