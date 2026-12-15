import { test, expect } from '@playwright/experimental-ct-react'

import { student } from './fixtures'
import { StudentInfoCardWrapper } from './Wrappers'

const mockUser = (isAdmin: boolean) =>
  test.beforeEach(async ({ router }) => {
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [], isAdmin } } }))
    await router.route('**/api/semesters/codes', route => route.fulfill({ json: { semesters: {}, years: {} } }))
  })

test.describe('StudentInfoCard for a basic user', () => {
  mockUser(false)

  test('shows credits and links to the student in Sisu', async ({ mount, page }) => {
    await mount(<StudentInfoCardWrapper student={student()} />)

    const card = page.locator('[data-cy="student-info-card"]')
    await expect(card).toContainText('010000001')
    await expect(card).toContainText('Credits: 180')
    await expect(page.locator('[data-cy="sisu-link"]')).toHaveAttribute(
      'href',
      'https://sisu.helsinki.fi/tutor/role/staff/student/hy-hlo-123/basic/basic-info'
    )
  })

  test('shows name and email only when student names are toggled on', async ({ mount, page }) => {
    await mount(<StudentInfoCardWrapper student={student()} />)

    const card = page.locator('[data-cy="student-info-card"]')
    await expect(card).not.toContainText('Testinen Teppo')
    await expect(card).not.toContainText('teppo.testinen@example.com')

    await page.locator('[data-cy="toggleStudentNames"]').click()
    await expect(card).toContainText('Testinen Teppo')
    await expect(card).toContainText('teppo.testinen@example.com')

    await page.locator('[data-cy="toggleStudentNames"]').click()
    await expect(card).not.toContainText('Testinen Teppo')
  })

  test('shows zero credits for a student without any', async ({ mount, page }) => {
    await mount(<StudentInfoCardWrapper student={{ ...student(), credits: undefined as unknown as number }} />)

    await expect(page.locator('[data-cy="student-info-card"]')).toContainText('Credits: 0')
  })

  test('hides the update button', async ({ mount, page }) => {
    await mount(<StudentInfoCardWrapper student={student()} />)

    await expect(page.locator('[data-cy="student-info-card"]')).toContainText('Updated at')
    await expect(page.getByRole('button', { name: 'Update student' })).toHaveCount(0)
  })
})

test.describe('StudentInfoCard for an admin', () => {
  mockUser(true)

  test('shows the update button', async ({ mount, page }) => {
    await mount(<StudentInfoCardWrapper student={student()} />)

    await expect(page.getByRole('button', { name: 'Update student' })).toBeVisible()
  })
})
