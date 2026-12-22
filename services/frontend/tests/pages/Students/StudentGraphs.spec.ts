import { test, expect } from '../../fixtures'

test.describe('StudentGraphs grade graph', () => {
  test.beforeEach(async ({ page, mount }) => {
    await page.route('**/api/semesters/codes', route => route.fulfill({ json: { semesters: {}, years: {} } }))
    await mount('pages/Students/StudentGraphs/TwoCourses')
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
