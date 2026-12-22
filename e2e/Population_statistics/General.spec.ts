import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020, pathToMathMSc2020 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/populations')
})

test('shows class with default filters', async ({ page }) => {
  await page.goto(pathToMathBSc2020)
  await expect(page.getByTestId('filtered-students')).toBeVisible()
  await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
  await expect(page.getByText('Class of 2020 - 2021, 30 students')).toBeVisible()
  await expect(page.getByText('Showing 27 out of 30 students')).toBeVisible()

  await expect(page.getByText('Excludes exchange students')).toBeVisible()
  await expect(page.getByText('Excludes students with non-degree study right')).toBeVisible()
  await expect(page.getByText('Excludes students who have transferred out of this programme')).toBeVisible()
  await expect(page.getByTestId('filtered-students')).toBeVisible()
})

test('advanced settings filter by starting semester', async ({ page }) => {
  await page.goto(pathToMathMSc2020)

  await expect(page.getByText('Credit accumulation (for 26 students)')).toBeVisible()
  await expect(page).toHaveURL(/.*semesters=FALL&semesters=SPRING.*/)

  await page.getByTestId('advanced-toggle').click()

  // only spring
  await page.getByTestId('toggle-fall').click()
  await page.getByText('Fetch class').click()

  await expect(page.getByText('Credit accumulation (for 17 students)')).toBeVisible()
  await expect(page).not.toHaveURL(/.*semesters=FALL.*/)

  await page.getByTestId('advanced-toggle').click()
  await page.getByTestId('toggle-fall').click()
  await page.getByTestId('toggle-spring').click()
  await page.getByText('Fetch class').click()

  await expect(page.getByText('Credit accumulation (for 9 students)')).toBeVisible()
  await expect(page).not.toHaveURL(/.*semesters=SPRING.*/)

  await page.getByTestId('advanced-toggle').click()
  await page.getByTestId('toggle-spring').click()
  await page.getByText('Fetch class').click()

  await expect(page.getByText('Credit accumulation (for 26 students)')).toBeVisible()
  await expect(page).toHaveURL(/.*semesters=FALL&semesters=SPRING.*/)
})
