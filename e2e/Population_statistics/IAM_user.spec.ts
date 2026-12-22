import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020 } from './helper'

test.describe('When using IAM user', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, pathToMathBSc2020, 'onlyiamrights')
    await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
    await expect(page.getByText('Class of 2020 - 2021, 30 students')).toBeVisible()
  })

  test('Population statistics is visible', async ({ page }) => {
    const card = page.getByTestId('PopulationQueryCard')
    await expect(card.getByText('Excludes exchange students')).toBeVisible()
    await expect(card.getByText('Excludes students with non-degree study right')).toBeVisible()
    await expect(card.getByText('Excludes students who have transferred out of this programme')).toBeVisible()
  })

  test('Only correct panels are visible', async ({ page }) => {
    const panelParent = page.getByTestId('panelview-parent')
    await expect(panelParent.getByText('Credit accumulation (for 27 students)')).toBeVisible()
    await expect(panelParent.getByText('Credit statistics')).toBeVisible()
    await expect(panelParent.getByText('Age distribution')).toBeVisible()
    await expect(panelParent.getByText('Courses of class')).toBeVisible()
  })

  test('Age filter is not visible', async ({ page }) => {
    await expect(page.locator("[data-cy='filtered-students']")).toBeVisible()
    await expect(page.locator("[data-cy='Age-filter-card']")).not.toBeVisible()
  })

  test('Students tab is not available', async ({ page }) => {
    await expect(page.getByText('Students (27)')).not.toBeVisible()
  })
})
