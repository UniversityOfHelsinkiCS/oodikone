import { test, expect } from '@playwright/experimental-ct-react'

import { course, student } from './fixtures'
import { StudentGraphsWrapper } from './Wrappers'

const courses = [course('MAT11001', '2021-10-01', '3'), course('MAT11002', '2022-03-01', '5')]

test.describe('StudentGraphs grade graph', () => {
  test.beforeEach(async ({ router, mount, page }) => {
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [] } } }))
    await router.route('**/api/semesters/codes', route => route.fulfill({ json: { semesters: {}, years: {} } }))
    await mount(<StudentGraphsWrapper student={student({ courses })} />)
    await page.getByRole('tab', { name: 'Grade graph' }).click()
  })

  test('shows the total mean by default', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Show total mean' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByLabel('Group size')).toHaveCount(0)
  })

  test('shows an editable group size only for the group mean', async ({ page }) => {
    await page.getByRole('button', { name: 'Show group mean' }).click()
    const groupSize = page.getByLabel('Group size')
    await expect(groupSize).toHaveValue('5')

    await groupSize.fill('10')
    await expect(groupSize).toHaveValue('10')

    await page.getByRole('button', { name: 'Show semester mean' }).click()
    await expect(page.getByRole('button', { name: 'Show semester mean' })).toHaveAttribute('aria-pressed', 'true')
    await expect(groupSize).toHaveCount(0)
  })

  test('ignores a group size that is not a number', async ({ page }) => {
    await page.getByRole('button', { name: 'Show group mean' }).click()
    const groupSize = page.getByLabel('Group size')

    await groupSize.fill('abc')
    await expect(groupSize).toHaveValue('5')
  })
})
