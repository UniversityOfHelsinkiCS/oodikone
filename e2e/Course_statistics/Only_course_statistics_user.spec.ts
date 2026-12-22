import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { checkTableContents, openAttemptsTab, searchByCourseCode, TKT10002 } from './helper'

test.describe('Only course statistics', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/coursestatistics', 'onlycoursestatistics')
    await expect(page).toHaveURL('/coursestatistics')
  })

  test('Some features of Course Statistics are hidden for courseStatistics-users without other rights', async ({
    page,
  }) => {
    await searchByCourseCode(page, TKT10002.code)
    await page.getByTestId(`course-${TKT10002.code}`).click()

    await expect(page).toHaveURL(url => url.searchParams.get('courses') === TKT10002.groupId)

    await expect(page.getByText('Filter statistics by degree programmes')).not.toBeVisible()
    await expect(page.getByText('Show population')).not.toBeVisible()
    await expect(page.getByText('Faculty statistics')).toBeDisabled()

    await openAttemptsTab(page)
    const emptyYear = (year: string) => [year, 'NA', 'NA', 'NA', 'NA', 'NA']

    const attemptsTableContents = [
      // [Time, Total attempts, Passed, Failed, Pass rate, Enrollments]
      ['Total *', 244, 223, 21, '91.39 %', 82],
      emptyYear('2023-2024'),
      ['2022-2023', 44, 28, 0, '63.64 %', 44],
      ['2021-2022', 38, 27, 0, '71.05 %', 38],
      ['2020-2021', 34, 34, 0, '100.00 %', null],
      ['2019-2020', 60, 57, 3, '95.00 %', null],
      ['2018-2019', 46, 39, 7, '84.78 %', null],
      ['2017-2018', 35, 26, 9, '74.29 %', null],
      ['2016-2017', 7, 6, 1, '85.71 %', null],
      emptyYear('2015-2016'),
      ['2014-2015', 7, 6, 1, '85.71 %', null],
      emptyYear('2013-2014'),
      emptyYear('2012-2013'),
      emptyYear('2011-2012'),
      emptyYear('2010-2011'),
      emptyYear('2009-2010'),
      emptyYear('2008-2009'),
      emptyYear('2007-2008'),
      emptyYear('2006-2007'),
      emptyYear('2005-2006'),
      emptyYear('2004-2005'),
      emptyYear('2003-2004'),
      emptyYear('2002-2003'),
      emptyYear('2001-2002'),
      emptyYear('2000-2001'),
      emptyYear('1999-2000'),
    ]

    await openAttemptsTab(page)
    await checkTableContents(page, attemptsTableContents)
  })
})
