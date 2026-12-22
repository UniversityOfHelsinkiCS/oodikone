import { expect, test } from '@playwright/test'
import { initWithGroups } from './helper'

test.describe('Without associated degree programme and year', () => {
  test.beforeEach(async ({ page }) => {
    await initWithGroups(page, '/studyguidancegroups/sgg-cypress-2')
  })

  test('shows correct panes', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Oma ohjausryhmä' })).toBeVisible()
    await expect(page.getByTestId('Credit accumulation (for 2 students)')).toBeVisible()
    await expect(page.getByTestId('Age distribution')).toBeVisible()
    await expect(page.getByTestId('Courses of population')).toBeVisible()
    await expect(page.getByText('Students (2)')).toBeVisible()
    await expect(page.getByTestId('Credit statistics')).not.toBeVisible()
  })

  test('students table has correct tabs', async ({ page }) => {
    await page.getByText('Students (2)').click()
    await expect(page.getByTestId('student-table-tabs').getByRole('tab', { name: 'General' })).toBeVisible()
  })

  test('general tab has correct columns', async ({ page }) => {
    const columns = [
      'Student number',
      'Credits',
      'Start date',
      'Degree programmes',
      'TVEX',
      'Tags',
      'Total',
      'Since 1.1.1970',
      'University',
    ]
    await page.getByText('Students (2)').click()
    await expect(page.getByTestId('ooditable-general').locator('table thead th')).toHaveText(columns)
  })
})

test.describe('With associated degree programme and year', () => {
  test.beforeEach(async ({ page }) => {
    await initWithGroups(page, '/studyguidancegroups/sgg-cypress-1')
  })

  test('shows associated programme and year', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'MAT kandit 2020' })).toBeVisible()
    await expect(page.getByLabel('Associated degree programme')).toHaveText('Matemaattisten tieteiden kandiohjelma')
    await expect(page.getByLabel('Associated starting academic')).toHaveText('2020 - 2021')
  })

  test('shows correct panes', async ({ page }) => {
    await expect(page.getByTestId('Credit accumulation (for 3 students)')).toBeVisible()
    await expect(page.getByTestId('Credit statistics')).toBeVisible()
    await expect(page.getByTestId('Age distribution')).toBeVisible()
    await expect(page.getByTestId('Courses of population')).toBeVisible()
    await expect(page.getByText('Students (3)')).toBeVisible()
  })

  test('toggles credits from the associated academic year', async ({ page }) => {
    const filter = page.getByTestId('ParticipationDate-filter-card')
    await expect(filter).toHaveAttribute('data-active', 'false')
    await page.getByTestId('Credit accumulation (for 3 students)').click()
    await page.getByText('Show credits starting from the associated academic year').click()

    await expect(filter).toHaveAttribute('data-active', 'true')
    await expect(page.locator('.date-picker').first().locator('input')).toHaveValue('01.08.2020')
    await expect(page.getByText('Reset All Filters')).toBeVisible()
    await page.getByText('Show credits starting from the associated academic year').click()
    await expect(filter).toHaveAttribute('data-active', 'false')
  })

  test('students table has correct tabs', async ({ page }) => {
    await page.getByText('Students (3)').click()
    await expect(page.getByTestId('student-table-tabs').getByRole('tab')).toHaveText([
      'General',
      'Courses',
      'Modules',
      'Progress',
    ])
  })

  test('general tab has correct columns', async ({ page }) => {
    const columns = [
      'Student number',
      'Status',
      'Credits',
      'Prior to bachelor',
      'Start date',
      'Curriculum period',
      'Latest attainment date (HOPS)',
      'Graduation date',
      'Semesters present',
      'Study track',
      'Other programmes',
      'Transferred From',
      'Admission Type',
      'Gender',
      'Citizenships',
      'TVEX',
      'Tags',
      'Total',
      'In study plan',
      'Since start in programme',
      'Credits',
      'Courses',
      'University',
      'Study right',
      'Programme',
    ]
    await page.getByText('Students (3)').click()
    await expect(page.getByTestId('ooditable-general').locator('table thead th')).toHaveText(columns)
  })
})

test('back button returns to overview', async ({ page }) => {
  await initWithGroups(page, '/studyguidancegroups/sgg-cypress-1')
  await page.getByRole('button', { name: 'Back to groups' }).click()
  await expect(page).toHaveURL('/studyguidancegroups')
})
