import type {
  GetFacultiesResponse,
  GetFacultyBasicStatsResponse,
  GetFacultyCreditStatsResponse,
  GetFacultyStudentStatsResponse,
  GetFacultyThesisStatsResponse,
} from '@/types/api/faculty'

export const faculty: GetFacultiesResponse = {
  code: 'H50',
  id: 'hy-org-1000000911',
  name: {
    fi: 'Matemaattis-luonnontieteellinen tiedekunta',
    en: 'Faculty of Science',
    sv: 'Matematisk-naturvetenskapliga fakulteten',
  },
}

const yearLabel = (year: number, isAcademicYear: boolean) => (isAcademicYear ? `${year} - ${year + 1}` : `${year}`)

const info = (isAcademicYear: boolean, titles: string[]) => ({
  graphStats: [{ name: titles[1], data: [5, 10] }],
  programmeTableStats: {},
  tableStats: [
    [yearLabel(2023, isAcademicYear), 10],
    [yearLabel(2022, isAcademicYear), 5],
  ],
  titles,
})

export const basicStats = (isAcademicYear: boolean): GetFacultyBasicStatsResponse => ({
  graduationInfo: info(isAcademicYear, ['', 'All']),
  id: faculty.id,
  programmeNames: {},
  studentInfo: info(isAcademicYear, ['', 'Started']),
  years: [2022, 2023],
})

export const thesisStats = (isAcademicYear: boolean): GetFacultyThesisStatsResponse => ({
  ...info(isAcademicYear, ['', 'Total']),
  id: faculty.id,
  programmeNames: {},
  years: [2022, 2023],
})

export const creditStats: GetFacultyCreditStatsResponse = {
  codes: [],
  ids: [],
  programmeNames: {},
}

const studentTableTitles = [
  '',
  'All',
  'Started\nstudying',
  'Present',
  'Absent',
  'Passive',
  'Graduated',
  'Cancelled',
  'Has recent attainment',
  'Close to graduation',
  'Men',
  'Women',
  'Other / Unknown',
  'Finland',
  'Other',
]

const studentTableRow = (year: string, all: number) => [
  year,
  all,
  ...studentTableTitles.slice(2).flatMap(() => [all, '100.0 %']),
]

export const studentStats: GetFacultyStudentStatsResponse = {
  facultyTableStats: {
    '2023 - 2024': studentTableRow('2023 - 2024', 10),
    Total: studentTableRow('Total', 10),
  },
  facultyTableStatsExtra: {},
  id: faculty.id,
  programmeNames: {},
  programmeStats: {},
  titles: studentTableTitles,
  years: ['2023 - 2024', 'Total'],
}
