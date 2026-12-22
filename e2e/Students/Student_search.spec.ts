import { expect, test } from '@playwright/test'
import { openStudent, openStudentSearch, searchFor, student } from './helper'

test.beforeEach(async ({ page }) => {
  await openStudentSearch(page)
})

test('finds student by name', async ({ page }) => {
  await searchFor(page, student.lastName)
  await expect(page.locator('table tbody tr')).toHaveCount(1)
  await expect(page.getByRole('cell', { name: student.studentNumber })).toBeVisible()
})

test('finds student by student number', async ({ page }) => {
  await searchFor(page, student.studentNumber)
  await expect(page.getByText(student.studentNumber)).toBeVisible()
})

test('clicking a student opens the student page', async ({ page }) => {
  await openStudent(page, student.studentNumber)
  await expect(page.getByText('Matemaattisten tieteiden kandiohjelma (01.08.2020–31.07.2027)')).toBeVisible()
})

test('going back returns to search', async ({ page }) => {
  await openStudent(page, student.studentNumber)
  await page.goBack()
  await expect(page.getByText('Student number')).toHaveCount(0)
  await expect(page.getByText('Credits')).toHaveCount(0)
})

test('unknown name finds no students', async ({ page }) => {
  await searchFor(page, 'SWAG LITTINEN')
  await expect(page.getByText('Student number')).toHaveCount(0)
})

test('unknown student number finds no students', async ({ page }) => {
  await searchFor(page, '999999999')
  await expect(page.getByText('No students found')).toBeVisible()
})
