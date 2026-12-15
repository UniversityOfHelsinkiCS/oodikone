import { test, expect } from '@playwright/experimental-ct-react'
import type { Page } from '@playwright/test'

import { StatisticsTab } from '@/components/PopulationComponents/CreditGainStats/StatisticsTab'
import type { FormattedStudent } from '@oodikone/shared/types'

const programme = 'KH50_001'
const PASSED = 4
const APPROVED = 9
const FAILED = 10

type Credit = { credits: number; credittypecode?: number; isStudyModuleCredit?: boolean }

const student = (admissionType: string | null, credits: Credit[]): FormattedStudent =>
  ({
    courses: credits.map(({ credits, credittypecode = PASSED, isStudyModuleCredit = false }) => ({
      credits,
      credittypecode,
      isStudyModuleCredit,
    })),
    studyRights: [{ admissionType, cancelled: false, studyRightElements: [{ code: programme }] }],
  }) as unknown as FormattedStudent

const students = [
  student('Todistusvalinta', [{ credits: 60 }]),
  student('Todistusvalinta', [{ credits: 150 }]),
  student(null, [{ credits: 100 }]),
  student('Muu', [{ credits: 200 }]),
  student('Avoin väylä', [
    { credits: 250 },
    { credits: 50, credittypecode: APPROVED },
    { credits: 40, credittypecode: FAILED },
    { credits: 180, isStudyModuleCredit: true },
  ]),
]

const expectTable = async (page: Page, type: string, size: number, values: string[]) => {
  const table = page.locator(`[data-cy="statistics-table-${type}"]`)
  await expect(table.locator('[data-cy="credit-stats-population-size"]')).toHaveText(`(n = ${size})`)
  await expect(table.locator('tbody tr')).toHaveText(
    ['Total credits', 'Average', 'Median', 'Standard deviation', 'Minimum', 'Maximum'].map(
      (row, index) => `${row}${values[index]}`
    )
  )
}

test.describe('StatisticsTab', () => {
  test('calculates credit statistics for the whole population', async ({ mount, page }) => {
    await mount(<StatisticsTab filteredStudents={students} programme={programme} />)

    await expectTable(page, 'All students of the population', 5, ['810.00', '162.00', '150.00', '83.52', '60', '300'])
  })

  test('groups the statistics by admission type', async ({ mount, page }) => {
    await mount(<StatisticsTab filteredStudents={students} programme={programme} />)

    await expect(page.getByText('By admission type')).toBeVisible()
    await expectTable(page, 'Todistusvalinta', 2, ['210.00', '105.00', '105.00', '45.00', '60', '150'])
    await expectTable(page, 'Muu', 1, ['200.00', '200.00', '200.00', '0.00', '200', '200'])
    await expectTable(page, 'Avoin väylä', 1, ['300.00', '300.00', '300.00', '0.00', '300', '300'])
    await expectTable(page, 'Ei valintatapaa', 1, ['100.00', '100.00', '100.00', '0.00', '100', '100'])
    await expect(page.locator('[data-cy="statistics-table-Valintakoe"]')).toHaveCount(0)
  })

  test('does not group when no student has an admission type', async ({ mount, page }) => {
    const withoutAdmissionTypes = [student(null, [{ credits: 10 }]), student(null, [{ credits: 20 }])]
    await mount(<StatisticsTab filteredStudents={withoutAdmissionTypes} programme={programme} />)

    await expectTable(page, 'All students of the population', 2, ['30.00', '15.00', '15.00', '5.00', '10', '20'])
    await expect(page.getByText('By admission type')).toHaveCount(0)
    await expect(page.locator('[data-cy^="statistics-table-"]')).toHaveCount(1)
  })

  test('renders nothing for an empty population', async ({ mount, page }) => {
    await mount(<StatisticsTab filteredStudents={[]} programme={programme} />)

    await expect(page.locator('[data-cy^="statistics-table-"]')).toHaveCount(0)
  })
})
