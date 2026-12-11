import { describe, it, assert } from 'vitest'

import {
  acceptedGraduatedTexts,
  closeToGraduationTexts,
  graduationTimesCharts,
  programmesBeforeOrAfterTexts,
} from '@/services/newsletter/descriptions'
import { generateNewsletterCharts, generateNewsletterSource } from '@/services/newsletter'
import { graduationStats, programmeData } from './fixtures'

const programmeUrl = (code: string, section: string) =>
  `https://oodikone.helsinki.fi/study-programme/${code}?tab=0&section=${section}`

const masterWithCombo = {
  ...programmeData('MH50_001', 'Matikan maisteri'),
  comboGraduationTimes: graduationStats.graduationTimes,
}

void describe('Newsletter descriptions', () => {
  it('should link accepted vs graduated to the programme overview graph', () => {
    assert.include(
      acceptedGraduatedTexts('KH50_001').description,
      `\\href{${programmeUrl('KH50_001', 'students-of-the-degree-programme')}}{Students of the degree programme - graduated and accepted}`
    )
  })

  it('should state the close to graduation credit threshold of the programme', () => {
    assert.include(closeToGraduationTexts('MH30_001', 330).description, 'completed at least 330 credits')
    assert.notInclude(closeToGraduationTexts('T920101', null).description, 'completed at least')
    assert.include(
      closeToGraduationTexts('KH50_001', 140).description,
      `\\href{https://oodikone.helsinki.fi/study-programme/KH50_001?tab=1&section=students-of-the-degree-programme-by-starting-year}{Students of the degree programme by starting year}`
    )
    assert.include(
      closeToGraduationTexts('KH50_001', 140).description,
      '\\href{https://oodikone.helsinki.fi/close-to-graduation?programme=KH50_001}'
    )
  })

  it('should describe close to graduation and cancelled in their own paragraphs like the chart legend', () => {
    const paragraphs = closeToGraduationTexts('KH50_001', 140).description.trim().split('\n\n')

    assert.lengthOf(paragraphs, 3)
    assert.match(paragraphs[1], /^\\textbf\{Close to graduation\} includes students who have completed at least 140/)
    assert.match(paragraphs[2], /^\\textbf\{Cancelled\} includes students who have cancelled their study right/)
    assert.match(
      closeToGraduationTexts('T920101', null).description,
      /\\textbf\{Close to graduation\} is not counted for this programme/
    )
  })

  it('should list the introduction questions in English and in italic Finnish', () => {
    const { introduction } = acceptedGraduatedTexts('KH50_001')
    const [english, finnish] = introduction.split('\n\n')

    assert.strictEqual(english.match(/\\item /g)?.length, 3)
    assert.match(english, /^\\begin\{itemize\}\[nosep\]\n\\item How many students graduate/)
    assert.match(finnish, /^\{\\itshape\n\\begin\{itemize\}\[nosep\]\n\\item Kuinka paljon/)
  })

  it('should ask bachelor programmes where graduates continue and master programmes where students come from', () => {
    const bachelor = programmesBeforeOrAfterTexts('KH50_001', 'after').introduction
    const master = programmesBeforeOrAfterTexts('MH50_001', 'before').introduction

    assert.include(bachelor, "Which master's programmes are most popular among bachelor's students?")
    assert.notInclude(bachelor, "Which bachelor's programmes do students")
    assert.include(master, "Which bachelor's programmes do students starting the master's programme come from?")
    assert.notInclude(master, "Which master's programmes are most popular")
  })

  it('should describe and link the programmes table by direction', () => {
    assert.include(
      programmesBeforeOrAfterTexts('KH50_001', 'after').description,
      programmeUrl('KH50_001', 'primary-master-programme-studies-after-this-programme')
    )
    assert.include(
      programmesBeforeOrAfterTexts('MH50_001', 'before').description,
      programmeUrl('MH50_001', 'primary-bachelor-programme-studies-before-this-programme')
    )
  })

  it('should link each graduation times chart to its section in the overview', () => {
    const [bachelor] = graduationTimesCharts(programmeData('KH50_001', 'Matikan kandi'))
    const [combo, master] = graduationTimesCharts(masterWithCombo)

    assert.include(bachelor.texts.title, programmeUrl('KH50_001', 'bachelor-study-right'))
    assert.include(combo.texts.title, programmeUrl('MH50_001', 'bachelor-master-study-right'))
    assert.include(master.texts.title, programmeUrl('MH50_001', 'master-study-right'))
  })

  it('should mention excluded absences under every graduation times chart', () => {
    const charts = [
      ...graduationTimesCharts(programmeData('KH50_001', 'Matikan kandi')),
      ...graduationTimesCharts(masterWithCombo),
    ]

    assert.lengthOf(charts, 3)
    assert.isTrue(charts.every(({ texts }) => texts.description.includes('Periods of absence')))
    assert.include(
      charts[0].texts.description,
      '\\href{https://studies.helsinki.fi/instructions/article/normative-duration-studies-degrees#paragraph-611}{university rules}'
    )
  })

  it('should add a bachelor + master chart only when the programme has combined study rights', () => {
    assert.lengthOf(graduationTimesCharts(programmeData('MH50_001', 'Matikan maisteri')), 1)
    assert.include(Object.keys(generateNewsletterCharts([masterWithCombo])), 'MH50_001-average-graduation-combo.svg')
    assert.include(generateNewsletterSource([masterWithCombo]), '{MH50_001-average-graduation-combo}')
  })
})
