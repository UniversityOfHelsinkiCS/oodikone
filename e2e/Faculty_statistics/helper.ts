import { Page } from '@playwright/test'
import { init } from '../support/commands'

export const facultyName = 'Matemaattis-luonnontieteellinen tiedekunta'

export const openFaculty = async (page: Page, userId?: 'admin' | 'basic') => {
  await init(page, '/faculties', userId)
  await page.getByRole('link', { name: facultyName }).click()
}
