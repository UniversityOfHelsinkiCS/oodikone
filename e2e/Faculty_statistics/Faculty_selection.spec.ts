import { expect, test } from '@playwright/test'
import { init } from '../support/commands'

test.describe('Faculty selection', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/faculties')
  })

  test('contains faculty names and faculty codes', async ({ page }) => {
    const faculties = [
      ['Teologinen tiedekunta', 'H10'],
      ['Oikeustieteellinen tiedekunta', 'H20'],
      ['Lääketieteellinen tiedekunta', 'H30'],
      ['Humanistinen tiedekunta', 'H40'],
      ['Matemaattis-luonnontieteellinen tiedekunta', 'H50'],
      ['Farmasian tiedekunta', 'H55'],
      ['Bio- ja ympäristötieteellinen tiedekunta', 'H57'],
      ['Kasvatustieteellinen tiedekunta', 'H60'],
      ['Valtiotieteellinen tiedekunta', 'H70'],
      ['Svenska social- och kommunalhögskolan', 'H74'],
      ['Maatalous-metsätieteellinen tiedekunta', 'H80'],
      ['Eläinlääketieteellinen tiedekunta', 'H90'],
    ]

    await expect(page.getByRole('heading', { name: 'Faculties', exact: true })).toBeVisible()
    for (const [name, code] of faculties) {
      await expect(page.getByText(name, { exact: true })).toBeVisible()
      await expect(page.getByText(code, { exact: true })).toBeVisible()
    }
  })

  test('contains a working link to faculty page', async ({ page }) => {
    await page.getByRole('link', { name: 'Teologinen tiedekunta' }).click()
    await expect(page).toHaveURL('/faculties/hy-org-1000000580')
    await expect(page.getByText('Teologinen tiedekunta', { exact: true })).toBeVisible()
    await expect(page.getByText('H10', { exact: true })).toBeVisible()
  })
})
