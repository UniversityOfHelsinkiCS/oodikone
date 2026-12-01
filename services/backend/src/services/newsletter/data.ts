import { CloseToGraduationData } from '@oodikone/shared/routes/populations'
import { DegreeProgrammeType, Name, SpecialGroups, YearType } from '@oodikone/shared/types'
import { ChartGraduationTimes } from '@oodikone/shared/types/graduations'
import { BasicStats, ProgrammeGraduationStats } from '@oodikone/shared/types/studyProgramme'
import { getDegreeProgrammeType } from '../../util'
import { getBasicStats, getGraduationStats, setBasicStats, setGraduationStats } from '../analyticsService'
import { getCloseToGraduationData } from '../populations/closeToGraduation'
import { getCloseToGraduationCreditThreshold } from '../populations/closeToGraduationCriteria'
import { getProgrammeName } from '../studyProgramme'
import { getBasicStatsForStudytrack } from '../studyProgramme/studyProgrammeBasics'
import { getGraduationStatsForStudyTrack } from '../studyProgramme/studyProgrammeGraduations'
import { logStageDebug, logWarning } from './logging'

const YEAR_TYPE: YearType = 'ACADEMIC_YEAR'
const SPECIAL_GROUPS: SpecialGroups = 'SPECIAL_EXCLUDED'
const settingsFor = (yearType: YearType) => ({
  isAcademicYear: yearType === 'ACADEMIC_YEAR',
  includeAllSpecials: false,
})

/** Bachelor's programmes list the master's programmes graduates continued to, master's programmes the bachelor's programmes students came from */
export type ProgrammesBeforeOrAfterDirection = 'after' | 'before'

export type ProgrammesBeforeOrAfter = {
  direction: ProgrammesBeforeOrAfterDirection
  titles: string[]
  rows: string[][]
}

export type NewsletterProgrammeData = {
  code: string
  name: string
  basicStats: BasicStats
  graduationStats: ProgrammeGraduationStats
  graduationTimesByCalendarYear: ChartGraduationTimes
  comboGraduationTimesByCalendarYear: ChartGraduationTimes | null
  programmesBeforeOrAfter: ProgrammesBeforeOrAfter | null
  closeToGraduation: number
  closeToGraduationCredits: number | null
  cancelled: { year: string; count: number }
}

const getCachedBasicStats = async (code: string) => {
  const cached = await getBasicStats(code, null, YEAR_TYPE, SPECIAL_GROUPS)
  if (cached) return cached
  const stats = await getBasicStatsForStudytrack({
    studyProgramme: code,
    combinedProgramme: '',
    settings: settingsFor(YEAR_TYPE),
  })
  await setBasicStats(stats, YEAR_TYPE, SPECIAL_GROUPS)
  return stats
}

const getCachedGraduationStats = async (code: string, yearType: YearType) => {
  const cached = await getGraduationStats(code, null, yearType, SPECIAL_GROUPS)
  if (cached) return cached
  const stats = await getGraduationStatsForStudyTrack({ studyProgramme: code, settings: settingsFor(yearType) })
  await setGraduationStats(stats, yearType, SPECIAL_GROUPS)
  return stats
}

const nameToString = (name: string | number | Name) =>
  typeof name === 'object' ? (name.fi ?? name.en ?? '') : String(name)

const directionByDegreeType: Partial<Record<string, ProgrammesBeforeOrAfterDirection>> = {
  [DegreeProgrammeType.BACHELOR]: 'after',
  [DegreeProgrammeType.MASTER]: 'before',
}

export const buildProgrammesBeforeOrAfter = (
  stats: Pick<ProgrammeGraduationStats, 'programmesBeforeOrAfterTableStats' | 'programmesBeforeOrAfterTitles'>,
  degreeProgrammeType: string | null
): ProgrammesBeforeOrAfter | null => {
  const direction = degreeProgrammeType ? directionByDegreeType[degreeProgrammeType] : undefined
  if (!direction || !stats.programmesBeforeOrAfterTableStats) return null

  const titles = stats.programmesBeforeOrAfterTitles.map(String).filter(title => title !== 'Id')
  const rows = stats.programmesBeforeOrAfterTableStats.map(([code, _id, name, ...counts]) => [
    nameToString(code),
    nameToString(name),
    ...counts.map(nameToString),
  ])
  return { direction, titles, rows }
}

export type CloseToGraduationCounts = Record<string, number>

export const countCloseToGraduationByProgramme = (data: {
  bachelor: CloseToGraduationData[]
  masterAndLicentiate: CloseToGraduationData[]
}): CloseToGraduationCounts => {
  const counts: CloseToGraduationCounts = {}
  for (const student of [...data.bachelor, ...data.masterAndLicentiate]) {
    counts[student.programme.code] = (counts[student.programme.code] ?? 0) + 1
  }
  return counts
}

/** Reduced to counts right away so the student data of the whole university isn't kept in memory */
export const getCloseToGraduationCounts = async (): Promise<CloseToGraduationCounts | null> => {
  const data = await getCloseToGraduationData()
  return data ? countCloseToGraduationByProgramme(data) : null
}

export const getLatestCancelled = (stats: BasicStats) => {
  const cancelled = stats.graphStats.find(series => series.name === 'Cancelled')?.data ?? []
  const lastIndex = stats.years.length - 1
  return { year: String(stats.years[lastIndex] ?? ''), count: cancelled[lastIndex] ?? 0 }
}

export const getNewsletterProgrammeData = async (
  code: string,
  closeToGraduationCounts: CloseToGraduationCounts
): Promise<NewsletterProgrammeData | null> => {
  const [name, degreeProgrammeType, basicStats, graduationStats, calendarYearGraduationStats] = await Promise.all([
    getProgrammeName(code),
    getDegreeProgrammeType(code),
    getCachedBasicStats(code),
    getCachedGraduationStats(code, YEAR_TYPE),
    getCachedGraduationStats(code, 'CALENDAR_YEAR'),
  ])

  if (!code || !degreeProgrammeType || !basicStats || !graduationStats || !calendarYearGraduationStats) return null

  return {
    code,
    name: name?.en ?? name?.fi ?? code,
    basicStats,
    graduationStats,
    graduationTimesByCalendarYear: calendarYearGraduationStats.graduationTimes,
    comboGraduationTimesByCalendarYear: calendarYearGraduationStats.doCombo
      ? calendarYearGraduationStats.comboTimes
      : null,
    programmesBeforeOrAfter: buildProgrammesBeforeOrAfter(graduationStats, degreeProgrammeType),
    closeToGraduation: closeToGraduationCounts[code] ?? 0,
    closeToGraduationCredits: getCloseToGraduationCreditThreshold(code, degreeProgrammeType),
    cancelled: getLatestCancelled(basicStats),
  }
}

/** Programmes are loaded one at a time so that the statistics of only one programme are in memory at once */
export const getNewsletterProgrammesData = async (codes: string[]): Promise<(NewsletterProgrammeData | null)[]> => {
  const closeToGraduationCounts = await getCloseToGraduationCounts()
  if (!closeToGraduationCounts) {
    logWarning('close to graduation data could not be loaded')
    return codes.map(() => null)
  }

  const programmes: (NewsletterProgrammeData | null)[] = []
  for (const [index, code] of codes.entries()) {
    const startedAt = performance.now()
    const programme = await getNewsletterProgrammeData(code, closeToGraduationCounts)
    if (programme) logStageDebug(`loaded ${code} (${index + 1}/${codes.length})`, startedAt)
    else logWarning(`no data for programme ${code}`)
    programmes.push(programme)
  }
  return programmes
}
