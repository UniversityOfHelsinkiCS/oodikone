import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import {
  searchByCourseName,
  searchByCourseCode,
  clickNewQueryButton,
  TKT20003,
  TKT20001,
  BSCS1001,
  BSCS1003,
} from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test('Search should work on consecutive searches', async ({ page }) => {
  await searchByCourseCode(page, TKT20003.code)
  await page.getByTestId(`course-${TKT20003.code}`).click()

  await expect(page).toHaveURL(url => url.searchParams.get('courses') === TKT20003.groupId)

  await expect(page.getByRole('button', { name: 'Show population' })).toBeEnabled()
  await page.getByRole('button', { name: 'Show population' }).click()

  await expect(page.getByRole('heading', { name: TKT20003.code })).toBeVisible()

  await page.getByTestId('nav-bar-button-courseStatistics').click()

  await searchByCourseCode(page, TKT20001.code)
  await page.getByTestId(`course-${TKT20001.code}`).click()

  await expect(page).toHaveURL(url => url.searchParams.get('courses') === TKT20001.groupId)

  await expect(page.getByRole('button', { name: 'Show population' })).toBeEnabled()
  await page.getByRole('button', { name: 'Show population' }).click()

  await expect(page.getByText(TKT20001.code, { exact: true })).toBeVisible()
})

test('On searches with multiple courses, has correct links on the Course tab', async ({ page }) => {
  await expect(page.getByTestId('select-multiple-courses-toggle')).not.toBeChecked()
  await page.getByTestId('select-multiple-courses-toggle').click()
  await expect(page.getByTestId('select-multiple-courses-toggle')).toBeChecked()

  await searchByCourseCode(page, 'BSCS')
  await page.getByTestId(`course-${BSCS1003.code}`).click()
  await page.getByTestId(`course-${BSCS1001.code}`).click()

  await expect(page.getByText('Fetch statistics')).toBeEnabled()
  await page.getByText('Fetch statistics').click()

  await expect(page).toHaveURL(
    url => JSON.stringify(url.searchParams.getAll('courses')) === JSON.stringify([BSCS1001.groupId, BSCS1003.groupId])
  )

  await page.getByTestId('course-population-for-2023-2024').click()
  await expect(page.getByRole('heading', { name: 'Introduction to Programming' })).toBeVisible()
  await expect(page.getByText('Class of 2023-2024')).toBeVisible()
  await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()

  await page.goBack()

  await page.getByTestId('CourseSelector').click()
  await page.getByTestId('CourseSelectorOptionBSCS1003').click()

  // Check the link has updated correctly
  await expect(page.getByTestId('course-population-for-2022-2023')).toHaveAttribute(
    'href',
    new RegExp(BSCS1003.groupId)
  )
  await expect(page.getByTestId('CourseSelector').getByText('Data Structures and Algorithms')).toBeVisible()

  await page.getByTestId('course-population-for-2022-2023').click()
  await expect(page.getByText('Class of 2022-2023')).toBeVisible()
  await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()
})

test('Searching course by name displays right courses', async ({ page }) => {
  await expect(page.getByText('Search for courses')).toBeVisible()
  await searchByCourseName(page, 'tietokantojen perusteet')

  await expect(page.getByTestId('course-TKT10004').getByText('Tietokantojen perusteet', { exact: true })).toBeVisible()
  await page.getByTestId('course-TKT10004').click()

  await expect(page.getByText('Search for courses')).not.toBeVisible()

  await expect(page.getByText('TKT10004', { exact: true })).toBeVisible() // Tietokantojen perusteet
  await expect(page.getByText('AYTKT10004')).toBeVisible() // Avoin yo: Tietokantojen perusteet
  await expect(page.getByText('BSCS2001')).toBeVisible() // Introduction to Databases
  await expect(page.getByText('581328', { exact: true })).toBeVisible() // Tietokantojen perusteet
  await expect(page.getByText('A581328')).toBeVisible() //  Avoin yo: Tietokantojen perusteet

  await clickNewQueryButton(page)
  await expect(
    page.getByText('Please enter at least 5 characters for course name or 2 characters for course code.')
  ).toBeVisible()
})

// FIXME
test('Searching course by name displays right courses, 10 credit courses', async ({ page }) => {
  await expect(page.getByText('Search for courses')).toBeVisible()
  await searchByCourseName(page, 'tietorakenteet ja algoritmit')

  // There should be two identically named Tietorakenteet ja algoritmit courses.
  await expect(page.getByText('Tietorakenteet ja algoritmit', { exact: true })).toHaveCount(2)
  await page.getByTestId(`course-TKT20001`).click()
  await expect(page.getByText('Search for courses')).not.toBeVisible()

  await expect(page.getByText('TKT20001', { exact: true })).toBeVisible() // Tietorakenteet ja algoritmit
  await expect(page.getByText('AYTKT20001')).toBeVisible() // Avoin yo: Tietorakenteet ja algoritmit
  await expect(page.getByText('BSCS1003')).toBeVisible() // Data Structures and Algorithms
  await expect(page.getByText('58131', { exact: true })).toBeVisible() // Tietorakenteet

  await clickNewQueryButton(page)
  await expect(
    page.getByText('Please enter at least 5 characters for course name or 2 characters for course code.')
  ).toBeVisible()

  await searchByCourseName(page, 'tietorakenteet ja algoritmit')
  await page.getByTestId(`course-TKT20001`).click()

  await expect(page.getByText('Search for courses')).not.toBeVisible()
  await expect(page.getByText('TKT20001', { exact: true })).toBeVisible() // Tietorakenteet ja algoritmit
  await expect(page.getByText('AYTKT20001')).toBeVisible() // Avoin yo: Tietorakenteet ja algoritmit
  await expect(page.getByText('BSCS1003')).toBeVisible() // Data Structures and Algorithms
  await expect(page.getByText('58131', { exact: true })).toBeVisible() // Tietorakenteet
})

test('Provider organization select works', async ({ page }) => {
  await expect(page.getByText('Search for courses')).toBeVisible()
  await searchByCourseName(page, 'tietokantojen perusteet')

  await page.getByTestId(`course-TKT10004`).click()
  await expect(page.getByText('Search for courses')).not.toBeVisible()

  await expect(page.getByText('TKT10004', { exact: true })).toBeVisible() // Tietokantojen perusteet
  await expect(page.getByText('AYTKT10004')).toBeVisible() // Avoin yo: Tietokantojen perusteet
  await expect(page.getByText('BSCS2001')).toBeVisible() // Introduction to Databases
  await expect(page.getByText('581328', { exact: true })).toBeVisible() // Tietokantojen perusteet
  await expect(page.getByText('A581328')).toBeVisible() // Avoin yo: Tietokantojen perusteet

  await page.getByTestId('ProviderOrganizationSelect').click()

  await expect(page.getByTestId('ProviderOrganizationSelectOptionBoth')).toBeVisible()
  await expect(page.getByTestId('ProviderOrganizationSelectOptionRegular')).toBeVisible()
  await expect(page.getByTestId('ProviderOrganizationSelectOptionOpen')).toBeVisible()

  await expect(page.getByTestId('ProviderOrganizationSelectOptionBoth')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionRegular')).not.toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionOpen')).not.toHaveAttribute('aria-selected', 'true')

  await page.getByTestId('ProviderOrganizationSelectOptionRegular').click()

  await page.getByTestId('ProviderOrganizationSelect').click()
  await expect(page.getByTestId('ProviderOrganizationSelectOptionBoth')).not.toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionRegular')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionOpen')).not.toHaveAttribute('aria-selected', 'true')

  await page.getByTestId('ProviderOrganizationSelectOptionOpen').click()

  await page.getByTestId('ProviderOrganizationSelect').click()
  await expect(page.getByTestId('ProviderOrganizationSelectOptionBoth')).not.toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionRegular')).not.toHaveAttribute('aria-selected', 'true')
  await expect(page.getByTestId('ProviderOrganizationSelectOptionOpen')).toHaveAttribute('aria-selected', 'true')
})
