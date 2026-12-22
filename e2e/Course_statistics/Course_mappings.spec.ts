import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import {
  openStudentsTab,
  openAttemptsTab,
  searchByCourseCode,
  clickNewQueryButton,
  openSummaryTab,
  TKT20001,
  TKT10002,
} from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test.describe('Course mappings work', () => {
  test('Searching single course having substitution mappings shows course statistics', async ({ page }) => {
    await searchByCourseCode(page, TKT20001.code)
    await page.getByTestId(`course-${TKT20001.code}`).click()

    await expect(page).toHaveURL(url => url.searchParams.get('courses') === TKT20001.groupId)

    await expect(page.getByText('Tietorakenteet ja algoritmit', { exact: true })).toBeVisible() // The old 10credit variant
    await expect(page.getByText('TKT20001', { exact: true })).toBeVisible()
    await expect(page.getByText('58131')).toBeVisible()

    await openStudentsTab(page)
    await expect(page.locator('svg').filter({ hasText: 'Pass rate' })).toBeVisible()

    await openAttemptsTab(page)
    await expect(page.locator('svg').filter({ hasText: 'Pass rate' })).toBeVisible()

    await clickNewQueryButton(page)
    await expect(page.getByText('Search for courses')).toBeVisible()
  })

  test('Searching multiple courses having substitution mappings shows course statistics', async ({ page }) => {
    await expect(page.getByTestId('select-multiple-courses-toggle')).not.toBeChecked()
    await page.getByTestId('select-multiple-courses-toggle').click()
    await expect(page.getByTestId('select-multiple-courses-toggle')).toBeChecked()

    await searchByCourseCode(page, 'TKT')
    await page.getByTestId(`course-${TKT20001.code}`).click()
    await page.getByTestId(`course-${TKT10002.code}`).click()

    await expect(page.getByText('Fetch statistics')).toBeEnabled()
    await page.getByText('Fetch statistics').click()

    await expect(page).toHaveURL(
      url => JSON.stringify(url.searchParams.getAll('courses')) === JSON.stringify([TKT10002.groupId, TKT20001.groupId])
    )

    await openSummaryTab(page)
    await page.getByText('Tietorakenteet ja algoritmit').click()
    await expect(page.getByText('TKT10002')).toBeVisible()
    await expect(page.getByText('TKT20001')).toBeVisible()
    await expect(page.getByText('58131')).not.toBeVisible()

    await openSummaryTab(page)
    await page.getByText('Ohjelmoinnin perusteet').click()
    await expect(page.getByText('TKT10002')).toBeVisible()
    await expect(page.getByText('TKT20001')).toBeVisible()
    await expect(page.getByText('Käyttöjärjestelmät')).not.toBeVisible()
    await expect(page.getByText('581325')).not.toBeVisible()
  })
})
