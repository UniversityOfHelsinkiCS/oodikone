import { test, expect } from '../../fixtures'

test.describe('Faculty graduation times tab', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/faculties/*/graduationtimes*', route => route.fulfill({ status: 404 }))
  })

  test('info box contains the correct information', async ({ mount, page }) => {
    await mount('pages/Faculties/GraduationTimesTab/Default')

    const content = page.getByTestId('average-graduation-times-info-box-content')
    await page.getByTestId('average-graduation-times-info-box-button').click()
    await expect(content).toContainText('Opiskelijoiden keskimääräiset')
    await page.getByLabel('close-infobox').click()
    await expect(content).toBeHidden()
  })
})
