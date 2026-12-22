import { expect, type Page } from '@playwright/test'
import { init } from '../support/commands'

export const student = {
  lastName: 'Mårtensson',
  studentNumber: '550003',
}

export const searchFor = async (page: Page, value: string) => {
  await page.getByTestId('student-search').getByRole('textbox').fill(value)
}

export const openStudent = async (page: Page, studentNumber: string) => {
  await searchFor(page, studentNumber)
  await page.getByRole('cell', { name: studentNumber }).click()
}

export const openStudentSearch = async (page: Page) => {
  await init(page, '/students')
  await expect(page).toHaveURL(/\/students/)
  await expect(page.getByText('Show student names')).toBeVisible()
}
