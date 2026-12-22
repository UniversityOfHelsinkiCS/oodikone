import { expect, test } from '@playwright/test'
import { init } from '../support/commands'
import { pathToMathBSc2020 } from './helper'

test.beforeEach(async ({ page }) => {
  await init(page, '/populations')
})

test.describe('Credit statistics', () => {
  test("'Credits gained' tab shows correct statistics for all students of the class and also students grouped by admission type", async ({
    page,
  }) => {
    await page.goto(pathToMathBSc2020)
    const totalStudents = 27

    await expect(page.getByText('Credit statistics')).toBeVisible()
    await page.getByText('Credit statistics').click()

    await expect(page.getByTestId('credits-gained-tab')).toBeVisible()
    await page.getByTestId('credits-gained-tab').click()

    const limits = [1, 45, 90, 135, 180, null]
    const ranges = limits.map((limit, i) => (i === 0 ? [null, 0] : [limits[i - 1], limit])).reverse()

    const getTableData = (selector: string, numbersOfStudents: number[]) => {
      const studentsInCategory = numbersOfStudents.reduce((acc, val) => acc + val, 0)
      return ranges.map((range, index) => ({
        selector: `credits-gained-table-${selector}`,
        start: range[0],
        end: range[1],
        students: numbersOfStudents[index],
        percentage: `${((numbersOfStudents[index] / studentsInCategory) * 100).toFixed(1)}%`,
      }))
    }

    await expect(page.getByTestId('credits-gained-table-All students of the class')).toBeVisible()

    await expect(page.getByTestId('credits-gained-table-All students of the class').locator('th')).toHaveCount(4)
    await expect(page.getByTestId('credits-gained-table-All students of the class').locator('th')).toContainText([
      '',
      'Credits gained between 01.08.2020 and ', // Current date
      `Number of students` + `(n = ${totalStudents})`,
      'Percentage of population',
    ])

    await Promise.all(
      [
        getTableData('All students of the class', [9, 5, 7, 4, 2, 0]),
        getTableData('Avoin väylä', [0, 1, 3, 2, 0, 0]),
        getTableData('Muu', [0, 1, 1, 1, 0, 0]),
        getTableData('Todistusvalinta', [9, 3, 3, 1, 2, 0]),
      ].map(category =>
        Promise.all(
          category.map(async ({ selector, start, end, students, percentage }, index) => {
            let value
            if (start === null) {
              value = '0 credits'
            } else if (end === null) {
              value = `${start} ≤ credits`
            } else {
              value = `${start} ≤ credits < ${end}`
            }
            const bodyLocator = page.getByTestId(selector).getByTestId('credits-gained-table-body')
            await expect(bodyLocator).toBeVisible()
            const row = bodyLocator.locator('tr').nth(index)
            await expect(row.locator('td')).toHaveCount(4)
            await expect(row.locator('td')).toHaveText(['' /* Icon */, value, students.toString(), percentage])
          })
        )
      )
    )

    const numberOfStudentCounts = await page
      .getByTestId('credits-gained-table-All students of the class')
      .getByTestId('credits-gained-table-body')
      .locator('td:nth-child(3)')
      .allTextContents()
    const sum = numberOfStudentCounts.reduce((acc, t) => acc + parseInt(t, 10), 0)
    expect(sum).toBe(totalStudents)
  })

  test("'Statistics' tab shows correct statistics for all students of the class and also students grouped by admission type", async ({
    page,
  }) => {
    await page.goto(pathToMathBSc2020)
    await page.getByText('Credit statistics').click()

    await page.getByTestId('credit-statistics-tab').click()
    const rows = ['Total credits', 'Average', 'Median', 'Standard deviation', 'Minimum', 'Maximum']
    const categories = [
      {
        selector: 'All students of the population',
        data: ['6136.50', '227.28', '197.00', '117.94', '60', '533'],
        size: 27,
      },
      {
        selector: 'Muu',
        data: ['580.00', '193.33', '192.00', '36.75', '149', '239'],
        size: 3,
      },
      {
        selector: 'Todistusvalinta',
        data: ['3657.50', '203.19', '193.50', '98.35', '60', '460'],
        size: 18,
      },
      {
        selector: 'Avoin väylä',
        data: ['1899.00', '316.50', '257.00', '150.43', '150', '533'],
        size: 6,
      },
    ]

    await Promise.all(
      categories.map(async ({ selector, data, size }) => {
        const tableLocator = page.getByTestId(`statistics-table-${selector}`)
        await expect(tableLocator).toBeVisible()
        await expect(tableLocator.getByRole('heading', { level: 5, name: selector })).toBeVisible()

        await expect(tableLocator.getByTestId('credit-stats-population-size')).toContainText(`n = ${size}`)

        await Promise.all(
          rows.map((_, index) => {
            const row = tableLocator.locator('table tbody tr').nth(index)
            return expect(row.locator('td')).toHaveText([rows[index], data[index]])
          })
        )
      })
    )
  })
})
