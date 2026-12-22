import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/populations')
})

test.describe('Students', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(pathToMathBSc2020)
    const studentsHeading = page.getByText('Students (27)')
    const parentHasActive = await studentsHeading.evaluate(el => el.parentElement?.classList.contains('active'))
    if (!parentHasActive) await page.getByText('Students (27)').click()
  })

  test("'General tab' is usable", async ({ page }) => {
    const general = page.getByTestId('ooditable-general')
    await expect(general).toBeVisible()

    const row = general.locator('tbody').locator('tr').filter({ hasText: '489963' })
    await expect(row.locator('td')).toHaveCount(24)
    await expect(row.locator('td')).toHaveText(
      [
        '489963' + 'Sisu',
        'Graduated',
        241,
        0,
        169,
        0,
        0,
        2020,
        '2020-08-01',
        '2020-08-01',
        '',
        '',
        '2022-06-13',
        23,
        '',
        'Matematiikka',
        'Matematiikan ja tilastotieteen maisteriohjelma',
        'Matematiikan ja tilastotieteen maisteriohjelma',
        '',
        'Avoin väylä',
        'Male',
        'Suomi',
        '',
        '',
      ].map(n => n.toString())
    )
  })

  test("'Courses tab' is usable", async ({ page }) => {
    await page.getByTestId('student-table-tabs').getByText('Courses').click()
    const courses = page.getByTestId('ooditable-courses')
    await expect(courses.getByText('MAT11001')).toBeVisible()
    await expect(courses.getByText('MAT11004')).toBeVisible()
  })

  test("'Modules tab' Displays correct modules based on the selected programme", async ({ page }) => {
    await page.getByTestId('student-table-tabs').getByText('Modules').click()
    const modules = page.getByTestId('ooditable-modules')

    await expect(modules.getByText('MAT011')).toBeVisible()
    await expect(modules.getByText('MAT110')).toBeVisible()

    await page.getByText('Courses of class').click()
    await page.getByTestId('curriculum-picker').click()
    await page.getByText('2023–2026').click()
    await page.getByText('Courses of class').click()

    await expect(page.getByTestId('ooditable-modules').getByText('MAT011')).not.toBeVisible()
    await expect(page.getByTestId('ooditable-modules').getByText('MAT110')).toBeVisible()
  })

  test("Empty 'tags' tab has a link to the page where tags can be created", async ({ page }) => {
    await page.getByTestId('student-table-tabs').getByText('Tags').click()
    await expect(page.getByText('No tags defined. You can define them')).toBeVisible()
    await page.getByRole('link', { name: 'here' }).click()

    await expect(page).toHaveURL(/.*study-programme\/KH50_001\?tab=4.*/)
    await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
    await expect(page.getByText('Create new tag')).toBeVisible()
    await expect(page.getByTestId('create-button')).toBeDisabled()
  })
})
