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
  graduationStats,
  graduationTimesByCalendarYear: graduationStats.graduationTimes,
  comboGraduationTimesByCalendarYear: null,
  programmesBeforeOrAfter: {
    direction: 'after',
    titles: ['Code', 'Programme', '2023', '2024', '2025'],
    rows: [['MH50_001', 'Matematiikan maisteri', '1', '2', '3']],
  },
  closeToGraduation: 12,
  closeToGraduationCredits: 140,
  cancelled: { year: '2025', count: 7 },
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

export const wideGraduationTimesByCalendarYear: ChartGraduationTimes = {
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
  years: ['2022 - 2023', '2023 - 2024', '2024 - 2025', '2025 - 2026'],
  graphStats: [
    { name: 'Started studying', data: [55, 50, 52, 38] },
    { name: 'Accepted', data: [60, 55, 58, 40] },
    { name: 'Graduated', data: [58, 56, 58, 1] },
    { name: 'Cancelled', data: [5, 6, 7, 8] },
  ],
}
