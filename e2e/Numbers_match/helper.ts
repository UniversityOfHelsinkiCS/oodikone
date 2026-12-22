import { type Page } from '@playwright/test'

export type CourseData = [
  courseOrModule: string,
  code: string,
  groupId: string,
  name: string,
  total: number,
  passed: number,
  notCompleted: number,
  failed: number,
  enrolledNoGrade: number,
]

export const courseData: CourseData[] = [
  ['Course', 'MAT11001', 'hy-CU-117375151', 'Johdatus yliopistomatematiikkaan', 272, 253, 1 + 18, 1, 18],
  ['Course', 'MAT11003', 'hy-CU-117375413', 'Raja-arvot', 270, 249, 1 + 20, 1, 20],
  ['Course', 'MAT11004', 'hy-CU-117375487', 'Differentiaalilaskenta', 262, 248, 1 + 13, 1, 13],
  ['Course', 'MAT21002', 'hy-CU-117375793', 'Sarjat', 256, 250, 0 + 6, 0, 6],
  ['Course', 'MAT11005', 'hy-CU-117375607', 'Integraalilaskenta', 251, 234, 0 + 17, 0, 17],
  ['Course', 'MAT11002', 'hy-CU-117375394', 'Lineaarialgebra ja matriisilaskenta I', 247, 242, 1 + 4, 1, 4],
  ['Course', 'MAT12003', 'hy-CU-117376940', 'Todennäköisyyslaskenta I', 234, 227, 3 + 4, 3, 4],
  ['Course', 'MAT21001', 'hy-CU-117375754', 'Lineaarialgebra ja matriisilaskenta II', 230, 216, 4 + 10, 4, 10],
  ['Course', 'MAT21003', 'hy-CU-117375829', 'Vektorianalyysi I', 228, 202, 3 + 23, 3, 23],
  ['Course', 'MAT20005', 'hy-CU-120230575', 'Akateemiset taidot', 201, 178, 0 + 23, 0, 23],
  ['Module', 'MAT110', 'hy-SM-117412902', 'Matematiikka, perusopinnot', 195, 195, 0 + 0, 0, 0],
  ['Course', 'MAT21014', 'hy-CU-117377242', 'Johdatus logiikkaan I', 188, 170, 0 + 18, 0, 18],
]

export const MAT21003_GROUP_ID = 'hy-CU-117375829'

export const yearlyData = [
  [2017, 1, 0, 1, 0, 1 + 0],
  [2018, 31, 27, 4, 0, 4 + 0],
  [2019, 58, 56, 2, 0, 2 + 0],
  [2020, 63, 62, 1, 0, 1 + 0],
  [2021, 41, 35, 0, 6, 0 + 6],
  [2022, 28, 21, 0, 7, 0 + 7],
  [2023, 21, 1, 0, 20, 0 + 20],
] as const

// Copied from services/backend/src/services/studyProgramme/studyProgrammeHelpers.ts (almost)
export const getPercentage = (value: any, total: any) => {
  if (typeof value !== 'number' || typeof total !== 'number') return 'NA'
  if (total === 0) return 'NA'
  if (value === 0) return '0.00 %'
  return `${((value / total) * 100).toFixed(2)} %`
}

export const selectCourseStatus = async (page: Page, courseGroupId: string, status: string) => {
  await page.getByTestId(`courseFilter-${courseGroupId}-selector`).click()
  await page.getByRole('listbox').getByRole('option', { name: status }).click()
}

export const selectYear = async (page: Page, selector: string, option: string) => {
  await page.getByTestId(selector).click()
  await page.getByTestId(option).click()
}
