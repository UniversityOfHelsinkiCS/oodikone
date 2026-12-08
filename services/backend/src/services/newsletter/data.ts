import { DegreeProgrammeType, Name, SpecialGroups, YearType } from '@oodikone/shared/types'
import { ChartGraduationTimes } from '@oodikone/shared/types/graduations'
import { BasicStats, ProgrammeGraduationStats, StudyTrackStats } from '@oodikone/shared/types/studyProgramme'
import { getDegreeProgrammeType } from '../../util'
import {
  getBasicStats,
  getGraduationStats,
  getStudyTrackStats,
  setBasicStats,
  setGraduationStats,
  setStudyTrackStats,
} from '../analyticsService'
import { getCloseToGraduationCreditThreshold } from '../populations/closeToGraduationCriteria'
import { getProgrammeName } from '../studyProgramme'
import { getBasicStatsForStudytrack } from '../studyProgramme/studyProgrammeBasics'
import { getGraduationStatsForStudyTrack } from '../studyProgramme/studyProgrammeGraduations'
import { getStudyRightsInProgramme } from '../studyProgramme/studyRightFinders'
import { getStudyTrackStatsForStudyProgramme } from '../studyProgramme/studyTrackStats'
import { logStageDebug, logWarning } from './logging'

const YEAR_TYPE: YearType = 'CALENDAR_YEAR'
/** Same as the default of the special study rights toggle in the programme overview */
export const SPECIAL_GROUPS: SpecialGroups = 'SPECIAL_INCLUDED'
const includesAllSpecials = (specialGroups: SpecialGroups) => specialGroups === 'SPECIAL_INCLUDED'
const settingsFor = (yearType: YearType) => ({
  isAcademicYear: yearType === 'ACADEMIC_YEAR',
  includeAllSpecials: includesAllSpecials(SPECIAL_GROUPS),
})

/** Bachelor's programmes list the master's programmes graduates continued to, master's programmes the bachelor's programmes students came from */
export type ProgrammesBeforeOrAfterDirection = 'after' | 'before'

export type ProgrammesBeforeOrAfter = {
  direction: ProgrammesBeforeOrAfterDirection
  titles: string[]
  rows: string[][]
}

/** Columns of the "Students of the degree programme by starting year" table, academic years oldest first */
export type StartingYearStats = {
  years: string[]
  closeToGraduation: number[]
  cancelled: number[]
}

export type NewsletterProgrammeData = {
  code: string
  name: string
  basicStats: BasicStats

  // NOTE: The graduation stats are by YEAR_TYPE
  graduationTimes: ChartGraduationTimes
  comboGraduationTimes: ChartGraduationTimes | null

  programmesBeforeOrAfter: ProgrammesBeforeOrAfter | null
  startingYearStats: StartingYearStats
  closeToGraduationCredits: number | null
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

const getCachedStudyTrackStats = async (code: string) => {
  const cached = await getStudyTrackStats(code, null, SPECIAL_GROUPS)
  if (cached) return cached
  const stats = await getStudyTrackStatsForStudyProgramme({
    studyProgramme: code,
    settings: { specialGroups: includesAllSpecials(SPECIAL_GROUPS) },
    studyRightsOfProgramme: await getStudyRightsInProgramme(code, false, true),
  })
  await setStudyTrackStats(stats, SPECIAL_GROUPS)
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

const TOTAL_ROW = 'Total'

/** The year and All columns have one cell, every later column a count followed by a percentage */
const countCellIndex = (titles: string[], title: string) => {
  const titleIndex = titles.indexOf(title)
  if (titleIndex === -1) throw new Error(`Starting year table has no column ${title}`)
  return titleIndex < 2 ? titleIndex : 2 * titleIndex - 2
}

export const buildStartingYearStats = (
  stats: Pick<StudyTrackStats, 'mainStatsByYear' | 'populationTitles' | 'years'>
): StartingYearStats => {
  const years = stats.years.filter(year => year !== TOTAL_ROW)
  const column = (title: string) => {
    const cellIndex = countCellIndex(stats.populationTitles, title)
    return years.map(year => {
      const programmeRow = stats.mainStatsByYear[year]?.find(([label]) => label === year)
      return Number(programmeRow?.[cellIndex] ?? 0)
    })
  }
  return { years, closeToGraduation: column('Close to graduation'), cancelled: column('Cancelled') }
}

export const getNewsletterProgrammeData = async (code: string): Promise<NewsletterProgrammeData | null> => {
  const [name, degreeProgrammeType, basicStats, graduationStats, studyTrackStats] = await Promise.all([
    getProgrammeName(code),
    getDegreeProgrammeType(code),
    getCachedBasicStats(code),
    getCachedGraduationStats(code, 'CALENDAR_YEAR'),
    getCachedStudyTrackStats(code),
  ])

  if (!code || !degreeProgrammeType || !basicStats || !graduationStats || !studyTrackStats) return null

  return {
    code,
    name: name?.en ?? name?.fi ?? code,
    basicStats,
    // graduationStats,
    graduationTimes: graduationStats.graduationTimes,
    comboGraduationTimes: graduationStats.doCombo ? graduationStats.comboTimes : null,
    programmesBeforeOrAfter: buildProgrammesBeforeOrAfter(graduationStats, degreeProgrammeType),
    startingYearStats: buildStartingYearStats(studyTrackStats),
    closeToGraduationCredits: getCloseToGraduationCreditThreshold(code, degreeProgrammeType),
  }
}

/** Programmes are loaded one at a time so that the statistics of only one programme are in memory at once */
export const getNewsletterProgrammesData = async (codes: string[]): Promise<(NewsletterProgrammeData | null)[]> => {
  const programmes: (NewsletterProgrammeData | null)[] = []
  for (const [index, code] of codes.entries()) {
    const startedAt = performance.now()
    const programme = await getNewsletterProgrammeData(code)
    if (programme) logStageDebug(`loaded ${code} (${index + 1}/${codes.length})`, startedAt)
    else logWarning(`no data for programme ${code}`)
    programmes.push(programme)
  }
  return programmes
}
