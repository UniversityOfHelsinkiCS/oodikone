import { expect, test } from '@playwright/test'
import { openFaculty } from './helper'

test.describe('Basic information tab', () => {
  test('shows the correct tabs for an admin user', async ({ page }) => {
    await openFaculty(page, 'admin')
    const tabs = page.getByTestId('faculty-tabs')
    await expect(tabs).toContainText('Basic information')
    await expect(tabs).toContainText('Students by starting year')
    await expect(tabs).toContainText('Graduation times')
    await expect(tabs).toContainText('Update statistics')
  })

  test('shows the correct tabs for Basic user', async ({ page }) => {
    await openFaculty(page)

    const tabs = page.getByTestId('faculty-tabs')
    await expect(tabs).toContainText('Basic information')
    await expect(tabs).toContainText('Students by starting year')
    await expect(tabs).toContainText('Graduation times')
    await expect(tabs).not.toContainText('Update statistics')
  })
})
