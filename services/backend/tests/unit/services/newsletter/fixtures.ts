import { ChartGraduationTimes } from '@oodikone/shared/types/graduations'
import { BasicStats, ProgrammeGraduationStats } from '@oodikone/shared/types/studyProgramme'
import { NewsletterProgrammeData } from '@/services/newsletter/data'

export const basicStats: BasicStats = {
  id: 'KH50_001',
  years: [2023, 2024, 2025],
  graphStats: [
    { name: 'Started studying', data: [90, 95, 100] },
    { name: 'Accepted', data: [100, 110, 120] },
    { name: 'Graduated', data: [40, 50, 60] },
    { name: 'Cancelled', data: [5, 6, 7] },
  ],
  tableStats: [],
  titles: [],
}

export const startingYearTitles = [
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

/** Row of the starting year table with distinct counts so that a wrong column is noticed */
export const startingYearRow = (label: string, cancelled: number, closeToGraduation: number) => [
  label,
  100,
  90,
  '90.0 %',
  60,
  '60.0 %',
  10,
  '10.0 %',
  5,
  '5.0 %',
  20,
  '20.0 %',
  cancelled,
  `${cancelled}.0 %`,
  50,
  '50.0 %',
  closeToGraduation,
  `${closeToGraduation}.0 %`,
  45,
  '45.0 %',
  52,
  '52.0 %',
  3,
  '3.0 %',
  85,
  '85.0 %',
  15,
  '15.0 %',
]

const emptyGraduationTimes = { goal: 6, medians: [] }

export const graduationStats: ProgrammeGraduationStats = {
  id: 'KH50_001',
  years: [2023, 2024, 2025],
  tableStats: [],
  titles: [],
  graphStats: [],
  graduationTimes: {
    goal: 6,
    medians: [
      {
        name: '2025',
        amount: 10,
        median: 7,
        average: 7.25,
        statistics: { onTime: 4, yearOver: 5, wayOver: 1 },
        times: [],
      },
      {
        name: '2024',
        amount: 8,
        median: 6,
        average: 6.5,
        statistics: { onTime: 5, yearOver: 3, wayOver: 0 },
        times: [],
      },
    ],
  },
  doCombo: false,
  comboTimes: emptyGraduationTimes,
  graduationTimesSecondProgramme: emptyGraduationTimes,
  programmesBeforeOrAfterTableStats: [
    ['MH50_001', 'MAT', { fi: 'Matematiikan maisteri', en: 'Maths master' }, 1, 2, 3],
  ],
  programmesBeforeOrAfterGraphStats: [],
  programmesBeforeOrAfterTitles: ['Code', 'Id', 'Programme', 2023, 2024, 2025],
}

export const programmeData = (code: string, name: string): NewsletterProgrammeData => ({
  code,
  name,
  basicStats,
  // graduationStats,
  graduationTimes: graduationStats.graduationTimes,
  comboGraduationTimes: null,
  programmesBeforeOrAfter: {
    direction: 'after',
    titles: ['Code', 'Programme', '2023', '2024', '2025'],
    rows: [['MH50_001', 'Matematiikan maisteri', '1', '2', '3']],
  },
  startingYearStats: {
    years: ['2022 - 2023', '2023 - 2024', '2024 - 2025'],
    closeToGraduation: [2, 3, 12],
    cancelled: [4, 5, 6],
  },
  closeToGraduationCredits: 140,
})

const wideYears = Array.from({ length: 10 }, (_, index) => `${2017 + index} - ${2018 + index}`)

export const wideProgrammesBeforeOrAfter: NewsletterProgrammeData['programmesBeforeOrAfter'] = {
  direction: 'after',
  titles: ['Code', 'Programme', ...wideYears],
  rows: [
    ['MH50_001', 'Matematiikan ja tilastotieteen maisteriohjelma', ...wideYears.map((_, index) => String(17 + index))],
    ['MH50_009', 'Tietojenkäsittelytieteen maisteriohjelma', ...wideYears.map(() => '128')],
    ['MH57_001', 'Ympäristömuutoksen ja globaalin kestävyyden maisteriohjelma', ...wideYears.map(() => '7')],
  ],
}

export const wideGraduationTimes: ChartGraduationTimes = {
  goal: 6,
  medians: Array.from({ length: 10 }, (_, index) => ({
    name: `${2025 - index}`,
    amount: 20 + index,
    median: 7,
    average: 6.5 + index / 10,
    statistics: { onTime: 10 + index, yearOver: 6, wayOver: 4 },
    times: [],
  })),
}

export const closeBasicStats: BasicStats = {
  ...basicStats,
  years: [2022, 2023, 2024, 2025],
  graphStats: [
    { name: 'Started studying', data: [55, 50, 52, 38] },
    { name: 'Accepted', data: [60, 55, 58, 40] },
    { name: 'Graduated', data: [58, 56, 58, 1] },
    { name: 'Cancelled', data: [5, 6, 7, 8] },
  ],
}

export const wideStartingYearStats: NewsletterProgrammeData['startingYearStats'] = {
  years: Array.from({ length: 10 }, (_, index) => `${2017 + index} - ${2018 + index}`),
  closeToGraduation: [30, 28, 25, 22, 19, 21, 9, 3, 0, 0],
  cancelled: [14, 12, 13, 10, 9, 7, 5, 6, 4, 1],
}
