import { test, expect } from '@playwright/test'
import { init } from '../support/commands'
import { visibleLinks, containsLinks, userButtonWorks } from './helper'

test.describe('User without rights', () => {
  test('sees correct navigation links', async ({ page }) => {
    await init(page, '', 'norights')
    await containsLinks(page, visibleLinks.norights)
    await userButtonWorks(page, 'norights')
  })
})

test.describe('Course statistics user', () => {
  test('sees correct navigation links', async ({ page }) => {
    await init(page, '', 'onlycoursestatistics')
    await containsLinks(page, visibleLinks.onlycoursestatistics)
    await userButtonWorks(page, 'onlycoursestatistics')
  })
})

test.describe('Basic user', () => {
  test('sees correct navigation links', async ({ page }) => {
    await init(page, '', 'basic')
    await containsLinks(page, visibleLinks.basic)
    await userButtonWorks(page, 'basic')
  })
})

test.describe('Admin user', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/users', 'admin')
  })

  test('sees correct navigation links', async ({ page }) => {
    await containsLinks(page, visibleLinks.admin)
    await userButtonWorks(page, 'admin')
  })

  test.describe('Mocking another user', () => {
    test.beforeEach(async ({ page }) => {
      await page.getByTestId('user-page-button-basic').click()

      await expect(page.getByText('Basic User')).toBeVisible()
      await expect(page.getByText('IAM Groups')).toBeVisible()
      await expect(page.getByText('Roles')).toBeVisible()
      await expect(page.getByText('Degree programme rights')).toBeVisible()

      await page.getByTestId('mock-button').click()
    })

    test('user button shows mocked user', async ({ page }) => {
      await userButtonWorks(page, 'basic', true)
    })

    test("only the mocked user's programmes are visible", async ({ page }) => {
      await page.route('**/api/populationstatistics/studyprogrammes', async route => {
        const response = await route.fetch()
        expect(response.status()).toBeLessThanOrEqual(304)
        await route.fulfill({ response })
      })

      await init(page, '/populations', 'basic')
      await expect(
        page.getByRole('heading', { name: 'Degree programme' }).or(page.getByRole('tab', { name: 'Degree programmes' }))
      ).toBeVisible()

      const populationProgrammeSelector = page.getByTestId('population-programme-selector')
      await expect(populationProgrammeSelector.getByPlaceholder('Select degree programme')).toBeVisible()

      const programmeSelectorParent = page.getByTestId('population-programme-selector-parent')
      await programmeSelectorParent.click()
      await expect(programmeSelectorParent).toContainText('Matematiikan ja tilastotieteen maisteriohjelma')
    })
  })
})
