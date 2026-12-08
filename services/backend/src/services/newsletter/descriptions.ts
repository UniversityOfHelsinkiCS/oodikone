import { CLOSE_TO_GRADUATION_FILTER_QUERY_PARAMS } from '@oodikone/shared/routes/closeToGraduation'
import { toSectionSlug } from '@oodikone/shared/util/sectionLink'
import { getGraduationGraphTitle } from '@oodikone/shared/util/studyProgramme'
import type { NewsletterProgrammeData, ProgrammesBeforeOrAfterDirection } from './data'
import { escapeLatex } from './latex'

const OODIKONE_URL = 'https://oodikone.helsinki.fi'

const BASIC_INFORMATION_TAB = 0
const STUDY_TRACKS_TAB = 1

const latexLink = (url: string, text: string) => `\\href{${url}}{${escapeLatex(text)}}`

const programmeSectionLink = (code: string, sectionTitle: string, text = sectionTitle, tab = BASIC_INFORMATION_TAB) =>
  latexLink(`${OODIKONE_URL}/study-programme/${code}?tab=${tab}&section=${toSectionSlug(sectionTitle)}`, text)

export const acceptedGraduatedDescription = (code: string) => `
${programmeSectionLink(code, 'Students of the degree programme', 'Students of the degree programme - graduated and accepted')} graph describes the yearly numbers of the accepted study rights and graduated students.

\\textbf{Accepted} includes students whose study right in the degree programme has started in the corresponding year. Student may have enrolled as absent or have not enrolled at all.

\\textbf{Graduated} includes students who have graduated in the corresponding year regardless of the study right start.
`

const programmesBeforeOrAfterSectionTitles: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after: 'Primary master programme studies after this programme',
  before: 'Primary bachelor programme studies before this programme',
}

const programmesBeforeOrAfterTexts: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after:
    'table includes master programmes in which graduated bachelor students of the programme have started. The annual division is done based on the start year of the master programme.',
  before:
    "table includes bachelor programmes in which master students studied before completing their bachelor's degree. The annual division is done based on the start year of the master programme.",
}

export const programmesBeforeOrAfterDescription = (code: string, direction: ProgrammesBeforeOrAfterDirection) => `
${programmeSectionLink(code, programmesBeforeOrAfterSectionTitles[direction])} -${programmesBeforeOrAfterTexts[direction]}
`

const barColorsText =
  'Green bar indicates the number of students graduated on target time, yellow indicates the number of students graduated maximum one year over target time. Red bar indicates the number of students that graduated over time.'

const UNIVERSITY_RULES_URL =
  'https://studies.helsinki.fi/instructions/article/normative-duration-studies-degrees#paragraph-611'

const absenceText = `Periods of absence have been excluded from the time-to-degree calculations based on ${latexLink(UNIVERSITY_RULES_URL, 'university rules')}.`

export type GraduationTimesChart = {
  isCombo: boolean
  heading: string
  description: string
  graduationTimes: NewsletterProgrammeData['graduationTimes']
}

const graduationTimesChart = (
  code: string,
  isCombo: boolean,
  graduationTimes: GraduationTimesChart['graduationTimes']
): GraduationTimesChart => {
  const title = getGraduationGraphTitle(code, isCombo)
  return {
    isCombo,
    heading: programmeSectionLink(code, title),
    description: `${barColorsText} ${absenceText}`,
    graduationTimes,
  }
}

/** Charts in the same order as in the programme overview */
export const graduationTimesCharts = (programme: NewsletterProgrammeData): GraduationTimesChart[] => [
  ...(programme.comboGraduationTimes
    ? [graduationTimesChart(programme.code, true, programme.comboGraduationTimes)]
    : []),
  graduationTimesChart(programme.code, false, programme.graduationTimes),
]

const closeToGraduationUrl = (code: string) => {
  const query = new URLSearchParams({ [CLOSE_TO_GRADUATION_FILTER_QUERY_PARAMS.programmes]: code })
  return `${OODIKONE_URL}/close-to-graduation?${query}`
}

const STARTING_YEAR_SECTION_TITLE = 'Students of the degree programme by starting year'

export const closeToGraduationDescription = (code: string, closeToGraduationCredits: number | null) => {
  const threshold = closeToGraduationCredits
    ? ` Close to graduation indicates the number of students who have completed at least ${closeToGraduationCredits} credits.`
    : ''
  return `
Close to graduation and cancelled are taken from the ${programmeSectionLink(code, STARTING_YEAR_SECTION_TITLE, STARTING_YEAR_SECTION_TITLE, STUDY_TRACKS_TAB)} table, which groups students by the academic year their study right in the programme started. Cancelled denotes the number of students who have cancelled their study right or whose study right has been terminated by the administration. Study right cannot be made active after cancellation.${threshold}

Student level breakdown that indicates in addition to completed credits, for example, whether the thesis is completed, can be observed in the ${latexLink(closeToGraduationUrl(code), 'close to graduation')} view. You can see only the students you have rights to view through programme rights.
`
}
