import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { initWithGroups } from './helper'

test('without study guidance groups shows the correct notification', async ({ page }) => {
  await init(page, '/studyguidancegroups', 'admin')
  await expect(page.getByRole('heading', { name: 'Study guidance groups' })).toBeVisible()
  await expect(page.getByText('You do not have access to any study guidance groups.')).toBeVisible()
})

test('without correct rights shows the correct notification', async ({ page }) => {
  await init(page, '/studyguidancegroups', 'basic')
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  await expect(
    page.getByText(
      "You don't currently have permission to view this page. If you believe this is a mistake, please contact oodikone@helsinki.fi."
    )
  ).toBeVisible()
})

test.describe('with study guidance groups', () => {
  test.beforeEach(async ({ page }) => {
    await initWithGroups(page, '/studyguidancegroups')
    await expect(page.getByRole('heading', { name: 'Study guidance groups' })).toBeVisible()
    await expect(page.getByText('You do not have access to any study guidance groups')).not.toBeVisible()
  })

  test('shows the correct data', async ({ page }) => {
    const row = page.getByTestId('study-guidance-group-overview-data-table').locator('tr')

    // NOTE: Only MAT kandit 2020 can be edited
    await expect(row.filter({ hasText: 'MAT kandit 2020' }).locator('td')).toHaveText([
      'MAT kandit 2020',
      '3',
      'Matemaattisten tieteiden kandiohjelma' + 'Edit',
      '2020 - 2021' + 'Edit',
    ])
    await expect(row.filter({ hasText: 'Oma ohjausryhmä' }).locator('td')).toHaveText([
      'Oma ohjausryhmä',
      '2',
      'Add degree programme',
      'Add starting year',
    ])
  })

  test('has working links to single study guidance groups', async ({ page }) => {
    await page.getByTestId('study-guidance-group-link-sgg-cypress-1').click()
    await expect(page).toHaveURL('/studyguidancegroups/sgg-cypress-1')
  })
})
