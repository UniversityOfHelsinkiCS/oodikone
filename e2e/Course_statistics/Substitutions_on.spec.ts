import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import {
  checkTableContents,
  toggleShowGrades,
  toggleSeparateBySemesters,
  openAttemptsTab,
  searchByCourseCode,
  clickAway,
} from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/coursestatistics')
  await expect(page).toHaveURL('/coursestatistics')
})

test.describe('Combine substitutions on', () => {
  test.beforeEach(async ({ page }) => {
    await expect(page).toHaveURL('/coursestatistics')
    await expect(page.getByText('Search for courses')).toBeVisible()
    await searchByCourseCode(page, 'TKT10002')
    await page.getByTestId(`course-TKT10002`).click()

    await expect(page.getByText('Search for courses')).not.toBeVisible()
    await expect(page.getByText('TKT10002', { exact: true })).toBeVisible() // Ohjelmoinnin perusteet
    await expect(page.getByText('AYTKT10002')).toBeVisible() // Avoin yo: Ohjelmoinnin perusteet
    await expect(page.getByText('BSCS1001')).toBeVisible() // Introduction to Programming
    await expect(page.getByText('581325', { exact: true })).toBeVisible() // Ohjelmoinnin perusteet
    await expect(page.getByText('A581325')).toBeVisible() //  Avoin yo: Ohjelmoinnin perusteet
  })

  test('time range has correct options', async ({ page }) => {
    await page.getByTestId('FromYearSelector').click()
    await expect(page.getByTestId('FromYearSelectorOption1999-2000')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('[data-cy^="FromYearSelectorOption"]')).toHaveCount(25)
    await clickAway(page)

    await page.getByTestId('ToYearSelector').click()
    await expect(page.getByTestId('ToYearSelectorOption2023-2024')).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('[data-cy^="ToYearSelectorOption"]')).toHaveCount(25)
    await clickAway(page)

    await expect(page.getByText('Show population')).toBeEnabled()
  })

  test.describe('Students tab', () => {
    test('Show grades off, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 253, 236, 8, 9, '93.28 %', '6.72 %'],
        ['2023-2024', 8, 2, 0, 6, '25.00 %', '75.00 %'],
        ['2022-2023', 31, 28, 0, 3, '90.32 %', '9.68 %'],
        ['2021-2022', 27, 27, 0, 0, '100.00 %', '0.00 %'],
        ['2020-2021', 33, 33, 0, null, '100.00 %', '0.00 %'],
        ['2019-2020', 57, 56, 1, null, '98.25 %', '1.75 %'],
        ['2018-2019', 39, 38, 1, null, '97.44 %', '2.56 %'],
        ['2017-2018', 28, 24, 4, null, '85.71 %', '14.29 %'],
        ['2016-2017', 7, 6, 1, null, '85.71 %', '14.29 %'],
        ['2015-2016', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['2014-2015', 6, 6, 0, null, '100.00 %', '0.00 %'],
        ['2013-2014', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2012-2013', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['2011-2012', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2010-2011', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2009-2010', 0, 0, 0, null, '–', '–'],
        ['2008-2009', 1, 0, 1, null, '0.00 %', '100.00 %'],
        ['2007-2008', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2006-2007', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2005-2006', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2004-2005', 0, 0, 0, null, '–', '–'],
        ['2003-2004', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['2002-2003', 0, 0, 0, null, '–', '–'],
        ['2001-2002', 0, 0, 0, null, '–', '–'],
        ['2000-2001', 0, 0, 0, null, '–', '–'],
        ['1999-2000', 2, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await checkTableContents(page, tableContents)
    })

    test('Show grades off, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 254, 236, 9, 9, '92.91 %', '7.09 %'],
        ['Syksy 2023', 8, 2, 0, 6, '25.00 %', '75.00 %'],
        ['Kevät 2023', 10, 10, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 18, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 11, 11, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 16, 16, 0, 0, '100.00 %', '0.00 %'],
        ['Kevät 2021', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 25, 25, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 26, 26, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 31, 30, 1, null, '96.77 %', '3.23 %'],
        ['Kevät 2019', 16, 16, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 24, 22, 2, null, '91.67 %', '8.33 %'],
        ['Kevät 2018', 20, 16, 4, null, '80.00 %', '20.00 %'],
        ['Syksy 2017', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 4, 3, 1, null, '75.00 %', '25.00 %'],
        ['Syksy 2016', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2016', 2, 2, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2015', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2015', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2014', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2014', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2013', 0, 0, 0, null, '–', '–'],
        ['Kevät 2013', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2012', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2012', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2011', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2011', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2010', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2010', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2009', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2009', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2008', 1, 0, 1, null, '0.00 %', '100.00 %'],
        ['Kevät 2008', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2007', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2007', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2006', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2006', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2005', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2005', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2004', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2004', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2003', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2003', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2002', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2002', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2001', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2001', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2000', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2000', 0, 0, 0, 0, '–', '–'],
        ['Syksy 1999', 2, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Fail, 1, 2, 3, 4, 5, Pass, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 253, 8, 4, 13, 9, 37, 168, 5, 9, '93.28 %', '6.72 %'],
        ['2023-2024', 8, 0, 0, 0, 0, 0, 2, 0, 6, '25.00 %', '75.00 %'],
        ['2022-2023', 31, 0, 0, 0, 0, 6, 22, 0, 3, '90.32 %', '9.68 %'],
        ['2021-2022', 27, 0, 0, 1, 0, 2, 24, 0, 0, '100.00 %', '0.00 %'],
        ['2020-2021', 33, 0, 0, 2, 1, 2, 27, 1, null, '100.00 %', '0.00 %'],
        ['2019-2020', 57, 1, 1, 5, 3, 9, 38, 0, null, '98.25 %', '1.75 %'],
        ['2018-2019', 39, 1, 3, 2, 2, 6, 25, 0, null, '97.44 %', '2.56 %'],
        ['2017-2018', 28, 4, 0, 1, 2, 6, 15, 0, null, '85.71 %', '14.29 %'],
        ['2016-2017', 7, 1, 0, 0, 1, 1, 4, 0, null, '85.71 %', '14.29 %'],
        ['2015-2016', 3, 0, 0, 1, 0, 0, 1, 1, null, '100.00 %', '0.00 %'],
        ['2014-2015', 6, 0, 0, 1, 0, 0, 2, 3, null, '100.00 %', '0.00 %'],
        ['2013-2014', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['2012-2013', 4, 0, 0, 0, 0, 3, 1, 0, null, '100.00 %', '0.00 %'],
        ['2011-2012', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['2010-2011', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['2009-2010', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['2008-2009', 1, 1, 0, 0, 0, 0, 0, 0, null, '0.00 %', '100.00 %'],
        ['2007-2008', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['2006-2007', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['2005-2006', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['2004-2005', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['2003-2004', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['2002-2003', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['2001-2002', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['2000-2001', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['1999-2000', 2, 0, 0, 0, 0, 0, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total students, Fail, 1, 2, 3, 4, 5, Pass, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 254, 9, 4, 13, 9, 37, 168, 5, 9, '92.91 %', '7.09 %'],
        ['Syksy 2023', 8, 0, 0, 0, 0, 0, 2, 0, 6, '25.00 %', '75.00 %'],
        ['Kevät 2023', 10, 0, 0, 0, 0, 3, 7, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 0, 0, 0, 0, 3, 15, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 11, 0, 0, 0, 0, 2, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 16, 0, 0, 1, 0, 0, 15, 0, 0, '100.00 %', '0.00 %'],
        ['Kevät 2021', 8, 0, 0, 0, 0, 0, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 25, 0, 0, 2, 1, 2, 19, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 26, 0, 1, 1, 2, 4, 18, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 31, 1, 0, 4, 1, 5, 20, 0, null, '96.77 %', '3.23 %'],
        ['Kevät 2019', 16, 0, 1, 1, 1, 2, 11, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 24, 2, 2, 1, 1, 4, 14, 0, null, '91.67 %', '8.33 %'],
        ['Kevät 2018', 20, 4, 0, 1, 0, 4, 11, 0, null, '80.00 %', '20.00 %'],
        ['Syksy 2017', 8, 0, 0, 0, 2, 2, 4, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 4, 1, 0, 0, 1, 0, 2, 0, null, '75.00 %', '25.00 %'],
        ['Syksy 2016', 3, 0, 0, 0, 0, 1, 2, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2016', 2, 0, 0, 1, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2015', 1, 0, 0, 0, 0, 0, 0, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2015', 3, 0, 0, 0, 0, 0, 0, 3, null, '100.00 %', '0.00 %'],
        ['Syksy 2014', 3, 0, 0, 1, 0, 0, 2, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2014', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2013', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['Kevät 2013', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2012', 4, 0, 0, 0, 0, 3, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2012', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2011', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2011', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2010', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2010', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2009', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2009', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2008', 1, 1, 0, 0, 0, 0, 0, 0, null, '0.00 %', '100.00 %'],
        ['Kevät 2008', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2007', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2007', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2006', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2006', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2005', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2005', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2004', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2004', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2003', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2003', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2002', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2002', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2001', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2001', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2000', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2000', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 1999', 2, 0, 0, 0, 0, 0, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })
  })

  test.describe('Attempts tab', () => {
    test.beforeEach(async ({ page }) => {
      await openAttemptsTab(page)
    })

    test('Show grades off, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, Passed, Failed, Pass rate, Enrollments]
        ['Total', 266, 241, 25, '90.60 %', 90],
        ['2023-2024', 8, 2, 0, '25.00 %', 8],
        ['2022-2023', 44, 28, 0, '63.64 %', 44],
        ['2021-2022', 38, 27, 0, '71.05 %', 38],
        ['2020-2021', 34, 34, 0, '100.00 %', null],
        ['2019-2020', 60, 57, 3, '95.00 %', null],
        ['2018-2019', 46, 39, 7, '84.78 %', null],
        ['2017-2018', 35, 26, 9, '74.29 %', null],
        ['2016-2017', 7, 6, 1, '85.71 %', null],
        ['2015-2016', 5, 3, 2, '60.00 %', null],
        ['2014-2015', 7, 6, 1, '85.71 %', null],
        ['2013-2014', 2, 1, 1, '50.00 %', null],
        ['2012-2013', 4, 4, 0, '100.00 %', null],
        ['2011-2012', 1, 1, 0, '100.00 %', null],
        ['2010-2011', 1, 1, 0, '100.00 %', null],
        ['2009-2010', 0, 0, 0, '–', null],
        ['2008-2009', 1, 0, 1, '0.00 %', null],
        ['2007-2008', 1, 1, 0, '100.00 %', null],
        ['2006-2007', 1, 1, 0, '100.00 %', null],
        ['2005-2006', 1, 1, 0, '100.00 %', null],
        ['2004-2005', 0, 0, 0, '–', null],
        ['2003-2004', 1, 1, 0, '100.00 %', null],
        ['2002-2003', 0, 0, 0, '–', null],
        ['2001-2002', 0, 0, 0, '–', null],
        ['2000-2001', 0, 0, 0, '–', null],
        ['1999-2000', 2, 2, 0, '100.00 %', null],
      ]
      await checkTableContents(page, tableContents)
    })

    test('Show grades off, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, Passed, Failed, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 254, 236, 9, 9, '92.91 %', '7.09 %'],
        ['Syksy 2023', 8, 2, 0, 6, '25.00 %', '75.00 %'],
        ['Kevät 2023', 10, 10, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 18, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 11, 11, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 16, 16, 0, 0, '100.00 %', '0.00 %'],
        ['Kevät 2021', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 25, 25, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 26, 26, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 31, 30, 1, null, '96.77 %', '3.23 %'],
        ['Kevät 2019', 16, 16, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 24, 22, 2, null, '91.67 %', '8.33 %'],
        ['Kevät 2018', 20, 16, 4, null, '80.00 %', '20.00 %'],
        ['Syksy 2017', 8, 8, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 4, 3, 1, null, '75.00 %', '25.00 %'],
        ['Syksy 2016', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2016', 2, 2, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2015', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2015', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2014', 3, 3, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2014', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2013', 0, 0, 0, null, '–', '–'],
        ['Kevät 2013', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2012', 4, 4, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2012', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2011', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2011', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2010', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2010', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2009', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2009', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2008', 1, 0, 1, null, '0.00 %', '100.00 %'],
        ['Kevät 2008', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2007', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2007', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2006', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2006', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2005', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2005', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2004', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2004', 1, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2003', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2003', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2002', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2002', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2001', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2001', 0, 0, 0, 0, '–', '–'],
        ['Syksy 2000', 0, 0, 0, 0, '–', '–'],
        ['Kevät 2000', 0, 0, 0, 0, '–', '–'],
        ['Syksy 1999', 2, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters off', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, 0, 1, 2, 3, 4, 5, Pass]
        ['Total', 266, 25, 6, 15, 9, 37, 169, 5],
        ['2023-2024', 8, 0, 0, 0, 0, 0, 2, 0],
        ['2022-2023', 44, 0, 0, 0, 0, 6, 22, 0],
        ['2021-2022', 38, 0, 0, 1, 0, 2, 24, 0],
        ['2020-2021', 34, 0, 0, 2, 1, 2, 28, 1],
        ['2019-2020', 60, 3, 2, 5, 3, 9, 38, 0],
        ['2018-2019', 46, 7, 3, 3, 2, 6, 25, 0],
        ['2017-2018', 35, 9, 1, 2, 2, 6, 15, 0],
        ['2016-2017', 7, 1, 0, 0, 1, 1, 4, 0],
        ['2015-2016', 5, 2, 0, 1, 0, 0, 1, 1],
        ['2014-2015', 7, 1, 0, 1, 0, 0, 2, 3],
        ['2013-2014', 2, 1, 0, 0, 0, 0, 1, 0],
        ['2012-2013', 4, 0, 0, 0, 0, 3, 1, 0],
        ['2011-2012', 1, 0, 0, 0, 0, 0, 1, 0],
        ['2010-2011', 1, 0, 0, 0, 0, 1, 0, 0],
        ['2009-2010', 0, 0, 0, 0, 0, 0, 0, 0],
        ['2008-2009', 1, 1, 0, 0, 0, 0, 0, 0],
        ['2007-2008', 1, 0, 0, 0, 0, 0, 1, 0],
        ['2006-2007', 1, 0, 0, 0, 0, 0, 1, 0],
        ['2005-2006', 1, 0, 0, 0, 0, 1, 0, 0],
        ['2004-2005', 0, 0, 0, 0, 0, 0, 0, 0],
        ['2003-2004', 1, 0, 0, 0, 0, 0, 1, 0],
        ['2002-2003', 0, 0, 0, 0, 0, 0, 0, 0],
        ['2001-2002', 0, 0, 0, 0, 0, 0, 0, 0],
        ['2000-2001', 0, 0, 0, 0, 0, 0, 0, 0],
        ['1999-2000', 2, 0, 0, 0, 0, 0, 2, 0],
      ]
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })

    test('Show grades on, separate by semesters on', async ({ page }) => {
      const tableContents = [
        // [Time, Total attempts, 0, 1, 2, 3, 4, 5, Pass, Enrolled no grade, Pass rate, Fail rate]
        ['Total', 254, 9, 4, 13, 9, 37, 168, 5, 9, '92.91 %', '7.09 %'],
        ['Syksy 2023', 8, 0, 0, 0, 0, 0, 2, 0, 6, '25.00 %', '75.00 %'],
        ['Kevät 2023', 10, 0, 0, 0, 0, 3, 7, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2022', 21, 0, 0, 0, 0, 3, 15, 0, 3, '85.71 %', '14.29 %'],
        ['Kevät 2022', 11, 0, 0, 0, 0, 2, 9, 0, 0, '100.00 %', '0.00 %'],
        ['Syksy 2021', 16, 0, 0, 1, 0, 0, 15, 0, 0, '100.00 %', '0.00 %'],
        ['Kevät 2021', 8, 0, 0, 0, 0, 0, 8, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2020', 25, 0, 0, 2, 1, 2, 19, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2020', 26, 0, 1, 1, 2, 4, 18, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2019', 31, 1, 0, 4, 1, 5, 20, 0, null, '96.77 %', '3.23 %'],
        ['Kevät 2019', 16, 0, 1, 1, 1, 2, 11, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2018', 24, 2, 2, 1, 1, 4, 14, 0, null, '91.67 %', '8.33 %'],
        ['Kevät 2018', 20, 4, 0, 1, 0, 4, 11, 0, null, '80.00 %', '20.00 %'],
        ['Syksy 2017', 8, 0, 0, 0, 2, 2, 4, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2017', 4, 1, 0, 0, 1, 0, 2, 0, null, '75.00 %', '25.00 %'],
        ['Syksy 2016', 3, 0, 0, 0, 0, 1, 2, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2016', 2, 0, 0, 1, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2015', 1, 0, 0, 0, 0, 0, 0, 1, null, '100.00 %', '0.00 %'],
        ['Kevät 2015', 3, 0, 0, 0, 0, 0, 0, 3, null, '100.00 %', '0.00 %'],
        ['Syksy 2014', 3, 0, 0, 1, 0, 0, 2, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2014', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2013', 0, 0, 0, 0, 0, 0, 0, 0, null, '–', '–'],
        ['Kevät 2013', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2012', 4, 0, 0, 0, 0, 3, 1, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2012', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2011', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2011', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2010', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2010', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2009', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2009', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2008', 1, 1, 0, 0, 0, 0, 0, 0, null, '0.00 %', '100.00 %'],
        ['Kevät 2008', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2007', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2007', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2006', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2006', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2005', 1, 0, 0, 0, 0, 1, 0, 0, null, '100.00 %', '0.00 %'],
        ['Kevät 2005', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2004', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2004', 1, 0, 0, 0, 0, 0, 1, 0, null, '100.00 %', '0.00 %'],
        ['Syksy 2003', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2003', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2002', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2002', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2001', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2001', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 2000', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Kevät 2000', 0, 0, 0, 0, 0, 0, 0, 0, 0, '–', '–'],
        ['Syksy 1999', 2, 0, 0, 0, 0, 0, 2, 0, null, '100.00 %', '0.00 %'],
      ]
      await toggleSeparateBySemesters(page)
      await toggleShowGrades(page)
      await checkTableContents(page, tableContents)
    })
  })

  test('changing time range limits year options', async ({ page }) => {
    await page.getByTestId('FromYearSelector').click()
    await page.getByTestId('FromYearSelectorOption2016-2017').click()
    await expect(page.getByTestId('FromYearSelectorOption2016-2017')).toHaveAttribute('aria-selected', 'true')
    await clickAway(page)

    await page.getByTestId('ToYearSelector').click()
    await page.getByTestId('ToYearSelectorOption2019-2020').click()
    await expect(page.getByTestId('ToYearSelectorOption2019-2020')).toHaveAttribute('aria-selected', 'true')
    await clickAway(page)

    await page.getByTestId('FromYearSelector').click()
    await expect(page.locator('[data-cy^="FromYearSelectorOption"]')).toHaveCount(21)
    await clickAway(page)

    await page.getByTestId('ToYearSelector').click()
    await expect(page.locator('[data-cy^="ToYearSelectorOption"]')).toHaveCount(8)
    await clickAway(page)

    await expect(page.getByText('Show population')).toBeEnabled()
  })
})
