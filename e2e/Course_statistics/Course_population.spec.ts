import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { searchByCourseCode, TKT20001, TKT10004 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test.describe('Course populations', () => {
  test('Can find course population', async ({ page }) => {
    await expect(page.getByText('Search for courses')).toBeVisible()
    await searchByCourseCode(page, 'TKT20003')
    await page.getByTestId(`course-TKT20003`).click()

    await expect(page.getByText('TKT20003')).toBeVisible() // Käyttöjärjestelmät
    await expect(page.getByText('582219')).toBeVisible() //  Käyttöjärjestelmät
    await page.getByTestId('course-population-for-2020-2021').click()

    await expect(page.getByText('Käyttöjärjestelmät')).toBeVisible()
    await expect(page.getByText('Class of 2020-2021, 19 students')).toBeVisible()
    await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()

    await expect(page.getByText('TKT20003')).toBeVisible()

    await page.getByText('Students (19)').click()
    await expect(page.getByText('394776')).toBeVisible()
    await expect(page.getByText('416369')).toBeVisible()
  })

  test('Population of course shows grades for each student', async ({ page }) => {
    await searchByCourseCode(page, TKT20001.code)
    await page.getByTestId(`course-${TKT20001.code}`).click()
    await expect(page).toHaveURL(url => url.searchParams.get('courses') === TKT20001.groupId)

    // This step should *not* be needed to make this test work (but it is)
    await expect(page.getByRole('heading', { name: 'Selected course' })).toBeVisible()

    await expect(page.getByText('TKT20001', { exact: true })).toBeVisible() // Tietorakenteet ja algoritmit
    await expect(page.getByText('AYTKT20001')).toBeVisible() // Avoin yo: Tietorakenteet ja algoritmit
    await expect(page.getByText('BSCS1003')).toBeVisible() // Data Structures and Algorithms
    await expect(page.getByText('58131')).toBeVisible() // Tietorakenteet

    await page.getByTestId('course-population-for-2019-2020').click()

    await expect(page.getByText('Tietorakenteet ja algoritmit')).toBeVisible()
    await expect(page.getByText('Class of 2019-2020, 33 students')).toBeVisible()
    await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()

    // Check grade field in Students tab
    await page.getByText('Students (33)').click()
    await expect(
      page.locator('tbody > tr').filter({ hasText: '394776' }).locator('td').nth(2).getByText('3')
    ).toBeVisible()
    await expect(
      page.locator('tbody > tr').filter({ hasText: '497388' }).locator('td').nth(2).getByText('2')
    ).toBeVisible()
  })

  test("In 'Course population' view, student numbers of students that the user isn't allowed to see are hidden", async ({
    page,
  }) => {
    await searchByCourseCode(page, 'TKT20001')
    await page.getByTestId(`course-TKT20001`).click()

    // This step should *not* be needed to make this test work (but it is)
    await expect(page.getByRole('heading', { name: 'Selected course' })).toBeVisible()

    await expect(page.getByText('TKT20001', { exact: true })).toBeVisible() //  Tietorakenteet ja algoritmit
    await expect(page.getByText('AYTKT20001', { exact: true })).toBeVisible() // Avoin yo: Tietorakenteet ja algoritmit
    await expect(page.getByText('BSCS1003')).toBeVisible() // Data Structures and Algorithms
    await expect(page.getByText('58131')).toBeVisible() // Tietorakenteet

    await page.getByTestId('course-population-for-2019-2020').click()

    await expect(page.getByText('Tietorakenteet ja algoritmit')).toBeVisible()
    await expect(page.getByText('Class of 2019-2020, 33 students')).toBeVisible()
    await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()

    await page.getByText('Students (33)').click()
    await expect(page.locator('tbody > tr').filter({ hasText: 'Hidden' })).toHaveCount(9)
  })
})

test('Language distribution is correct', async ({ page }) => {
  await searchByCourseCode(page, 'TKT20003')
  await page.getByTestId(`course-TKT20003`).click()
  await expect(page.getByText('TKT20003')).toBeVisible() // Käyttöjärjestelmät
  await expect(page.getByText('582219')).toBeVisible() // Käyttöjärjestelmät

  await page.getByTestId('course-population-for-2021-2022').click()

  await expect(page.getByText('Käyttöjärjestelmät')).toBeVisible()
  await expect(page.getByText('Class of 2021-2022')).toBeVisible()
  await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()

  // Check count column of Language distribution
  await page.getByText('Language distribution').click()
  await expect(
    page.locator('tbody > tr').filter({ hasText: 'finnish' }).locator('td').nth(1).getByText('5')
  ).toBeVisible()
  await expect(
    page.locator('tbody > tr').filter({ hasText: 'english' }).locator('td').nth(1).getByText('2')
  ).toBeVisible()
})

test('Has right to see all the students, because course provider is TKT', async ({ page }) => {
  await page.goto(`coursestatistics?courses=${encodeURIComponent(TKT10004.groupId)}&separate=false`)
  await page.getByTestId('course-population-for-2021-2022').click()
  await expect(page.getByText('Students (28)')).toBeVisible()
})
