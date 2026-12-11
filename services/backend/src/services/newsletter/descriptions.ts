import { CLOSE_TO_GRADUATION_FILTER_QUERY_PARAMS } from '@oodikone/shared/routes/closeToGraduation'
import { toSectionSlug } from '@oodikone/shared/util/sectionLink'
import { getGraduationGraphTitle } from '@oodikone/shared/util/studyProgramme'
import type { NewsletterProgrammeData, ProgrammesBeforeOrAfterDirection } from './data'
import { escapeLatex } from './latex'

const OODIKONE_URL = 'https://oodikone.helsinki.fi'

const BASIC_INFORMATION_TAB = 0
const STUDY_TRACKS_TAB = 1

const latexLink = (url: string, text: string) => `\\href{${url}}{${escapeLatex(text)}}`

/** Texts around one chart in the newsletter, rendered in order: title, introduction, chart, description */
export type ChartTexts = {
  title: string
  introduction: string
  description: string
}

const programmeSectionLink = (code: string, sectionTitle: string, text = sectionTitle, tab = BASIC_INFORMATION_TAB) =>
  latexLink(`${OODIKONE_URL}/study-programme/${code}?tab=${tab}&section=${toSectionSlug(sectionTitle)}`, text)

export const acceptedGraduatedTexts = (code: string): ChartTexts => ({
  title: 'Accepted vs Graduated',
  introduction: '',
  description: `
${programmeSectionLink(code, 'Students of the degree programme', 'Students of the degree programme - graduated and accepted')} graph describes the yearly numbers of the accepted study rights and graduated students.

\\textbf{Accepted} includes students whose study right in the degree programme has started in the corresponding year. Student may have enrolled as absent or have not enrolled at all.

\\textbf{Graduated} includes students who have graduated in the corresponding year regardless of the study right start.
`,
})

const programmesBeforeOrAfterOverviewSectionTitles: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after: 'Primary master programme studies after this programme',
  before: 'Primary bachelor programme studies before this programme',
}

const programmesBeforeOrAfterExplanations: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after:
    'table includes master programmes in which graduated bachelor students of the programme have started. The annual division is done based on the start year of the master programme.',
  before:
    "table includes bachelor programmes in which master students studied before completing their bachelor's degree. The annual division is done based on the start year of the master programme.",
}

const programmesBeforeOrAfterTitles: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after: 'Programmes graduates have continued to',
  before: 'Programmes students have come from',
}

export const programmesBeforeOrAfterTexts = (
  code: string,
  direction: ProgrammesBeforeOrAfterDirection
): ChartTexts => ({
  title: programmesBeforeOrAfterTitles[direction],
  introduction: '',
  description: `
${programmeSectionLink(code, programmesBeforeOrAfterOverviewSectionTitles[direction])} -${programmesBeforeOrAfterExplanations[direction]}
`,
})

const barColorsText =
  'Green bar indicates the number of students graduated on target time, yellow indicates the number of students graduated maximum one year over target time. Red bar indicates the number of students that graduated over time.'

const UNIVERSITY_RULES_URL =
  'https://studies.helsinki.fi/instructions/article/normative-duration-studies-degrees#paragraph-611'

const absenceText = `Periods of absence have been excluded from the time-to-degree calculations based on ${latexLink(UNIVERSITY_RULES_URL, 'university rules')}.`

export const graduationTimesSectionTexts: Omit<ChartTexts, 'description'> = {
  title: 'Graduation times by graduation year',
  introduction: 'Graduation years are calendar years.',
}

export type GraduationTimesChart = {
  isCombo: boolean
  texts: ChartTexts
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
    texts: {
      title: programmeSectionLink(code, title),
      introduction: '',
      description: `${barColorsText} ${absenceText}`,
    },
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

export const closeToGraduationTexts = (code: string, closeToGraduationCredits: number | null): ChartTexts => {
  const closeToGraduationDefinition = closeToGraduationCredits
    ? `includes students who have completed at least ${closeToGraduationCredits} credits.`
    : 'is not counted for this programme, as it has no credit limit for close to graduation.'
  return {
    title: 'Close to graduation and cancelled',
    introduction: '',
    description: `
${programmeSectionLink(code, STARTING_YEAR_SECTION_TITLE, STARTING_YEAR_SECTION_TITLE, STUDY_TRACKS_TAB)} table groups students by the academic year their study right in the degree programme has started.

\\textbf{Close to graduation} ${closeToGraduationDefinition} Student level breakdown that also includes other fields can be observed in the ${latexLink(closeToGraduationUrl(code), 'close to graduation')} view. You can see only the students you have rights to view.

\\textbf{Cancelled} includes students who have cancelled their study right or whose study right has been terminated by the administration. Study right cannot be made active after cancellation.
`,
  }
}
