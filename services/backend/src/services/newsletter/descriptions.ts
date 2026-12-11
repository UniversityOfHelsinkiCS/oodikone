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

const latexList = (items: string[]) => `\\begin{itemize}[nosep]
${items.map(item => `\\item ${item}`).join('\n')}
\\end{itemize}`

const introduction = (english: string[], finnish: string[]) =>
  `${latexList(english)}\n\n{\\itshape\n${latexList(finnish)}\n}`

const programmeSectionLink = (code: string, sectionTitle: string, text = sectionTitle, tab = BASIC_INFORMATION_TAB) =>
  latexLink(`${OODIKONE_URL}/study-programme/${code}?tab=${tab}&section=${toSectionSlug(sectionTitle)}`, text)

export const acceptedGraduatedTexts = (code: string): ChartTexts => ({
  title: 'Accepted vs Graduated',
  introduction: introduction(
    [
      'How many students graduate from the programme? Are enough students starting studies to reach the target number of degrees?',
      'Is the number of students starting the programme increasing or decreasing? Based on the number of accepted students, can the number of graduated be expected to rise or fall in the coming years?',
      'Is the number of accepted students significantly higher than the number of graduated? If many students who started studying do not graduate, what are the reasons?',
    ],
    [
      'Kuinka paljon ohjelmasta valmistuu opiskelijoita? Aloittaako ohjelmassa tarpeeksi opiskelijoista tavoiteltuun tutkintomäärään nähden?',
      'Onko aloittaneiden määrä nousussa / laskussa? Onko seuraavien vuosien tutkintomääriin aloittaneiden määrän perusteella luvassa nousua / laskua?',
      'Onko aloittaneiden määrä huomattavasti tutkintomäärää suurempi? Mikä on syynä, jos monet aloittaneet opiskelijat eivät valmistu?',
    ]
  ),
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

const programmesBeforeOrAfterIntroductions: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after: introduction(
    [
      "Which master's programmes are most popular among bachelor's students?",
      "If several master's options are available, are more or fewer students applying to a particular programme?",
    ],
    [
      'Mitkä optiomaisteriohjelmat ovat suosituimpia kandien keskuudessa?',
      'Onko muutoksia ohjelmasta jatkaneiden lukumäärissä? Ts. jos on useampi optio-ohjelma niin hakeeko entistä useampi / harvempi tiettyyn maisteriohjelmaan?',
    ]
  ),
  before: introduction(
    [
      "Which bachelor's programmes do students starting the master's programme come from?",
      "Are an increasing proportion of students starting the master's programme coming from a particular bachelor's programme?",
      "If the number of students graduating from a bachelor's programme decreases / increases, how does it affect the number of students starting in the master's programme?",
    ],
    [
      'Mistä kandiohjelmista jatkaneista maisteriohjelman aloittaneet koostuvat?',
      'Onko muutoksia ohjelmaan jatkaneiden lukumäärissä? Ts. tuleeko maisteriohjelman opiskelijat entistä enemmän tietystä kandiohjelmasta?',
      'Jos kandiohjelman tutkintomäärät laskevat / kasvavat niin kuinka tämä vaikuttaa maisteriohjelman aloittaneiden määriin?',
    ]
  ),
}

export const programmesBeforeOrAfterTexts = (
  code: string,
  direction: ProgrammesBeforeOrAfterDirection
): ChartTexts => ({
  title: programmesBeforeOrAfterTitles[direction],
  introduction: programmesBeforeOrAfterIntroductions[direction],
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
  introduction: `${introduction(
    [
      'How many students graduate within the target time, compared with those who graduate max one year overtime / more than one year overtime?',
      'Is the annual number of students graduating within the target time increasing / decreasing?',
      'How many students have graduated only a couple of months overtime? What were the last courses they completed? Could the programme have helped them graduate within the target time?',
    ],
    [
      'Paljonko tavoiteajassa valmistuneita on verrattuna korkeintaan vuosi / yli vuosi tavoiteajasta jääneisiin?',
      'Onko vuosittainen tavoiteajassa valmistuneiden määrä kasvussa / laskussa?',
      'Kuinka moni opiskelija on valmistunut vain pari kuukautta tavoiteajasta jääneenä? Mitkä ovat olleet näiden opiskelijoiden viimeiset opinnot? Olisiko ohjelma voinut edesauttaa heidän valmistumistansa tavoiteajassa?',
    ]
  )}

Graduation years are calendar years.`,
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
    introduction: introduction(
      [
        'Is there a significant number of students close to graduation? Can the programme help them complete their studies?',
        'How many students close to graduation can still graduate within the target time / max one year overtime? Has the programme ensured that these students can complete the required studies during the spring term and graduate by the end of July?',
        'Is the number of students who have cancelled their study right high? Is the number of students cancelling their study right increasing or decreasing? What explains a high number of students discontinuing their studies?',
      ],
      [
        'Onko lähellä valmistumista olevia opiskelijoita huomattavan paljon? Voiko ohjelma edesauttaa heidän opintojensa loppuunsaattamista?',
        'Kuinka moni lähellä valmistumista oleva voi vielä valmistua tavoiteajassa tai korkeintaan vuoden tavoiteajasta jäljessä? Onko ohjelmassa varmistettu, että näillä opiskelijoilla on mahdollisuus suorittaa tarvittavat opinnot kevätlukukauden aikana ja valmistua viimeistään heinäkuussa?',
        'Onko keskeyttäneiden määrä suuri? Onko vuosikursseittainen keskeyttäneiden määrä nousussa / laskussa? Mistä suuri keskeyttäneiden määrä johtuu?',
      ]
    ),
    description: `
${programmeSectionLink(code, STARTING_YEAR_SECTION_TITLE, STARTING_YEAR_SECTION_TITLE, STUDY_TRACKS_TAB)} table groups students by the academic year their study right in the degree programme has started.

\\textbf{Close to graduation} ${closeToGraduationDefinition} Student level breakdown that also includes other fields can be observed in the ${latexLink(closeToGraduationUrl(code), 'close to graduation')} view. You can see only the students you have rights to view.

\\textbf{Cancelled} includes students who have cancelled their study right or whose study right has been terminated by the administration. Study right cannot be made active after cancellation.
`,
  }
}
