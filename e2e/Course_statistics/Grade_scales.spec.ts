import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { checkGradeTable, searchByCourseCode, selectFromYear, KK_RUKIRJ, course50131, course200012 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test.describe('Course table can show non-standard grades', () => {
  test('Course table can show HT-TT grade scales', async ({ page }) => {
    await searchByCourseCode(page, KK_RUKIRJ.code)
    await page.getByTestId(`course-${KK_RUKIRJ.code}`).click()

    await expect(page).toHaveURL(url => url.searchParams.get('courses') === KK_RUKIRJ.groupId)

    await selectFromYear(page, '2019-2020')
    await expect(page.getByRole('button', { name: 'Show population' })).toBeEnabled()
    await page.getByRole('button', { name: 'Show population' }).click()

    const gradesTableContents = [
      [null, 'TT', 179],
      [null, 'No grade', 10],
      [null, 'HT', 179],
    ]
    await checkGradeTable(page, gradesTableContents)
  })

  test("Course table can show old master's thesis grade scales", async ({ page }) => {
    await searchByCourseCode(page, course50131.code)
    await page.getByTestId(`course-${course50131.code}`).click()

    await expect(page).toHaveURL(url => url.searchParams.get('courses') === course50131.groupId)

    await expect(page.getByText('Pro gradu -tutkielma tietojenkäsittelytieteessä')).toBeVisible() // 50131

    await expect(page.getByRole('button', { name: 'Show population' })).toBeEnabled()
    await page.getByRole('button', { name: 'Show population' }).click()

    await expect(page.getByText('Pro gradu -tutkielma tietojenkäsittelytieteessä')).toBeVisible()
    await expect(page.getByText('Class of 2007-2020, 10 students')).toBeVisible()
    await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()
    await expect(page.getByText('Showing 10 out of 10 students')).toBeVisible()

    const gradesTableContents = [
      [null, 'NSLA', 1],
      [null, 'L', 3],
      [null, 'ECLA', 5],
      [null, 'CL', 1],
    ]
    await checkGradeTable(page, gradesTableContents)
  })

  test('Shows correct statistics for courses with scale passed-failed', async ({ page }) => {
    await searchByCourseCode(page, course200012.code)
    await page.getByTestId(`course-${course200012.code}`).click()

    await expect(page).toHaveURL(url => url.searchParams.get('courses') === course200012.groupId)

    await expect(page.getByText('ON-310')).toBeVisible() // Tieteellisen kirjoittamisen seminaarin alkuopetus: Tieteellisen kirjallisen työn ja tiedonhankinnan perustaidot
    await expect(page.getByText('200012')).toBeVisible() // Tieteellisen kirjallisen työn ja tiedonhankinnan perustaidot

    await expect(page.getByRole('button', { name: 'Show population' })).toBeEnabled()
    await page.getByRole('button', { name: 'Show population' }).click()

    await expect(page.getByText('Tieteellisen kirjallisen työn ja tiedonhankinnan perustaidot')).toBeVisible()
    await expect(page.getByText('Class of 2011-2018, 4 students')).toBeVisible()
    await expect(page.getByText('Substitutions included, open and normal')).toBeVisible()
    await expect(page.getByText('Showing 4 out of 4 students')).toBeVisible()

    const gradesTableContents = [
      [null, 'Hyv.', 3],
      [null, 'Hyl.', 1],
    ]
    await checkGradeTable(page, gradesTableContents)
  })
})
