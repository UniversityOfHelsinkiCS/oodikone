import { testMockTime } from '../support/commands'

export const getEmptyYears = (isAcademicYear = false) => {
  const today = new Date(testMockTime)
  const latestYear = isAcademicYear && today.getMonth() < 7 ? today.getFullYear() - 1 : today.getFullYear()
  const years = []
  for (let year = latestYear; year >= 2024; year--) {
    if (isAcademicYear) {
      years.push(`${year} - ${year + 1}`)
    } else {
      years.push(year)
    }
  }
  return years
}
