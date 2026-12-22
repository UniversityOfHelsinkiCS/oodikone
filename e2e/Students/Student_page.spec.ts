import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { openStudent, openStudentSearch, student } from './helper'

test.describe('Student page', () => {
  test.beforeEach(async ({ page }) => {
    await openStudentSearch(page)
  })

  test('Can jump to course', async ({ page }) => {
    await openStudent(page, student.studentNumber)
    const courseRow = page.locator('tr').filter({ hasText: 'Tilastollinen päättely I (MAT12004)' })
    await courseRow.locator('a').click()
    await expect(page).toHaveURL(/\/coursestatistics/)
    await expect(page.getByText('MAT12004', { exact: true })).toBeVisible()
    await expect(page.getByText('AYMAT12004')).toBeVisible()
    await expect(page.getByText('57046', { exact: true })).toBeVisible()
  })

  test('Semester enrollments can be toggled', async ({ page }) => {
    await openStudent(page, student.studentNumber)
    const programmes = [
      'Oikeustieteen tohtoriohjelma',
      'Matemaattisten tieteiden kandiohjelma',
      'Oikeustieteen maisterin koulutusohjelmaOikeusnotaarin koulutusohjelma',
    ]
    const card = page.getByTestId('student-info-card')
    await card.getByText('Enrollments').click()
    await expect(card.locator('table tbody tr')).toHaveCount(3)
    await expect(card.locator('table tbody tr td:first-child')).toHaveText(programmes)
  })

  test('Can jump to population page', async ({ page }) => {
    await openStudent(page, student.studentNumber)
    await page
      .getByTestId('study-rights-section')
      .getByText('Matemaattisten tieteiden kandiohjelma')
      .getByRole('link')
      .click()
    await expect(page.getByText('Class of 2020 - 2021, 30 students')).toBeVisible()
  })
})

test.describe('Admin user', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/students', 'admin')
  })

  test('Does not crash if student has no study rights or courses', async ({ page }) => {
    await openStudent(page, '450730')
    await expect(page.getByText('Credits: 0')).toBeVisible()
  })

  test('Bachelor Honours section is not shown outside Faculty of Science', async ({ page }) => {
    await page.goto('/students/453146')
    await expect(page.getByRole('heading', { name: 'Bachelor Honours' })).toHaveCount(0)
  })

  test('Study plan courses are highlighted with a blue background', async ({ page }) => {
    await page.goto('/students/550789')
    const studyPlan = page.getByTestId('KH40_005-0')
    await expect(studyPlan).toContainText('Kulttuurien tutkimuksen kandiohjelma')
    await studyPlan.locator('td').filter({ hasText: 'Kulttuurien tutkimuksen kandiohjelma' }).click()
    await expect(page.locator('table tbody tr').filter({ hasText: 'Kandidaatintutkielma (KUKA-LIS222)' })).toHaveCSS(
      'background-color',
      'rgb(232, 244, 255)'
    )
  })

  test('Completed credits are displayed for a matching study plan', async ({ page }) => {
    await page.goto('/students/550789')
    const studyPlan = page.getByTestId('KH40_005-0')
    await expect(studyPlan).toContainText('Kulttuurien tutkimuksen kandiohjelma')
    await expect(studyPlan).toContainText('185 cr')
  })

  test('Completion percentage is displayed for an unfinished matching study plan', async ({ page }) => {
    await page.goto('/students/458723')
    const studyPlan = page.getByTestId('KH20_001-0')
    await expect(studyPlan).toContainText('Oikeusnotaarin koulutusohjelma')
    await expect(studyPlan).toContainText('69% (125 cr)')
  })
})
