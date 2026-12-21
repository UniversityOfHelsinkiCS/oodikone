import { test, expect } from '../../fixtures'

import { faculty, studentStats } from './fixtures'
import { StudentsByStartingYearTabWrapper } from './Wrappers'

test.describe('Faculty students by starting year tab', () => {
  let requestedSpecialGroups: (string | null)[]

  test.beforeEach(async ({ mount, router }) => {
    requestedSpecialGroups = []
    await router.route('**/api/faculties/*/studentstats*', route => {
      requestedSpecialGroups.push(new URL(route.request().url()).searchParams.get('special_groups'))
      return route.fulfill({ json: studentStats })
    })
    await router.route('**/api/faculties/*/progressstats*', route => route.fulfill({ status: 404 }))
    await mount(<StudentsByStartingYearTabWrapper faculty={faculty} />)
  })

  test('info box contains the correct information', async ({ page }) => {
    await page.getByTestId('faculty-student-table-info-box-button').click()
    await expect(page.getByTestId('faculty-student-table-info-box-content')).toContainText('Opiskelijat, joiden')
    await page.getByLabel('close-infobox').click()
    await expect(page.getByTestId('faculty-student-table-info-box-content')).toBeHidden()
  })

  test('percentage toggle shows percentages', async ({ page }) => {
    const table = page.getByTestId('faculty-student-stats-table')
    await expect(table).toBeVisible()
    await expect(table).not.toContainText('%')
    await page.getByTestId('percentage-toggle').click()
    await expect(table).toContainText('100.0 %')
  })

  test('study rights toggle excludes special study rights', async ({ page }) => {
    await expect.poll(() => requestedSpecialGroups.at(-1)).toBe('SPECIAL_INCLUDED')
    await page.getByTestId('study-right-toggle').click()
    await expect.poll(() => requestedSpecialGroups.at(-1)).toBe('SPECIAL_EXCLUDED')
  })
})
