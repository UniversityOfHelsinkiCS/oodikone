import { expect, Page } from '@playwright/test'

export const visibleLinks = {
  norights: ['University', 'Faculties', 'Feedback'],
  onlycoursestatistics: ['University', 'Courses', 'Special populations', 'Feedback'],
  basic: [] as string[],
  admin: [] as string[],
}

visibleLinks.basic = [...visibleLinks.onlycoursestatistics, 'Faculties', 'Programmes', 'Students']
visibleLinks.admin = [...visibleLinks.basic, 'Teachers', 'Admin']

export const containsLinks = async (page: Page, links: string[]) => {
  const navBar = page.getByTestId('nav-bar')
  await Promise.all(links.map(link => expect(navBar.getByText(link)).toBeVisible()))
}

export const userButtonWorks = async (page: Page, username: string, mocking = false) => {
  await page.getByTestId('nav-bar-user-button').click()

  await expect(page.getByText(mocking ? `Mocking as ${username}` : `Logged in as ${username}`)).toBeVisible()
  await expect(page.locator("[data-cy='language']")).toBeVisible()
  await expect(page.getByText('suomi')).toBeVisible()
  await expect(page.getByText('English')).toBeVisible()
  await expect(page.getByText('svenska')).toBeVisible()
  await expect(page.getByText(mocking ? 'Stop mocking' : 'Log out')).toBeVisible()
}
