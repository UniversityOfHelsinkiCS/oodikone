import { describe, it, assert } from 'vitest'

import {
  acceptedGraduatedDescription,
  closeToGraduationDescription,
  graduationTimesCharts,
  programmesBeforeOrAfterDescription,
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
      acceptedGraduatedDescription('KH50_001'),
      `\\href{${programmeUrl('KH50_001', 'students-of-the-degree-programme')}}{Students of the degree programme - graduated and accepted}`
    )
  })

  it('should state the close to graduation credit threshold of the programme', () => {
    assert.include(closeToGraduationDescription('MH30_001', 330), 'completed at least 330 credits')
    assert.notInclude(closeToGraduationDescription('T920101', null), 'completed at least')
    assert.include(
      closeToGraduationDescription('KH50_001', 140),
      `\\href{https://oodikone.helsinki.fi/study-programme/KH50_001?tab=1&section=students-of-the-degree-programme-by-starting-year}{Students of the degree programme by starting year}`
    )
    assert.include(
      closeToGraduationDescription('KH50_001', 140),
      '\\href{https://oodikone.helsinki.fi/close-to-graduation?programme=KH50_001}'
    )
  })

  it('should describe close to graduation and cancelled in their own paragraphs like the chart legend', () => {
    const paragraphs = closeToGraduationDescription('KH50_001', 140).trim().split('\n\n')

    assert.lengthOf(paragraphs, 3)
    assert.match(paragraphs[1], /^\\textbf\{Close to graduation\} includes students who have completed at least 140/)
    assert.match(paragraphs[2], /^\\textbf\{Cancelled\} includes students who have cancelled their study right/)
    assert.match(
      closeToGraduationDescription('T920101', null),
      /\\textbf\{Close to graduation\} is not counted for this programme/
    )
  })

  it('should describe and link the programmes table by direction', () => {
    assert.include(
      programmesBeforeOrAfterDescription('KH50_001', 'after'),
      programmeUrl('KH50_001', 'primary-master-programme-studies-after-this-programme')
    )
    assert.include(
      programmesBeforeOrAfterDescription('MH50_001', 'before'),
      programmeUrl('MH50_001', 'primary-bachelor-programme-studies-before-this-programme')
    )
  })

  it('should link each graduation times chart to its section in the overview', () => {
    const [bachelor] = graduationTimesCharts(programmeData('KH50_001', 'Matikan kandi'))
    const [combo, master] = graduationTimesCharts(masterWithCombo)

    assert.include(bachelor.heading, programmeUrl('KH50_001', 'bachelor-study-right'))
    assert.include(combo.heading, programmeUrl('MH50_001', 'bachelor-master-study-right'))
    assert.include(master.heading, programmeUrl('MH50_001', 'master-study-right'))
  })

  it('should mention excluded absences under every graduation times chart', () => {
    const charts = [
      ...graduationTimesCharts(programmeData('KH50_001', 'Matikan kandi')),
      ...graduationTimesCharts(masterWithCombo),
    ]

    assert.lengthOf(charts, 3)
    assert.isTrue(charts.every(({ description }) => description.includes('Periods of absence')))
    assert.include(
      charts[0].description,
      '\\href{https://studies.helsinki.fi/instructions/article/normative-duration-studies-degrees#paragraph-611}{university rules}'
    )
  })

  it('should add a bachelor + master chart only when the programme has combined study rights', () => {
    assert.lengthOf(graduationTimesCharts(programmeData('MH50_001', 'Matikan maisteri')), 1)
    assert.include(Object.keys(generateNewsletterCharts([masterWithCombo])), 'MH50_001-average-graduation-combo.svg')
    assert.include(generateNewsletterSource([masterWithCombo]), '{MH50_001-average-graduation-combo}')
  })
})
