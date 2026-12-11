import { describe, it, assert } from 'vitest'

import {
  escapeLatex,
  generateNewsletterCharts,
  generateNewsletterSource,
  latexProgrammesBeforeOrAfter,
  latexProgrammeTemplate,
  latexYearHeader,
  withLatestTableYears,
} from '@/services/newsletter'
import { basicStats, graduationStats, programmeData, wideProgrammesBeforeOrAfter } from './fixtures'

void describe('LaTeX generator', () => {
  it('should generate LaTeX boilerplate correctly', () => {
    const content = generateNewsletterSource([])

    assert.include(content, '\\documentclass')
    assert.include(content, '\\begin{document}')
    assert.include(content, '\\end{document}')
  })

  it('should generate programme template for each programme', () => {
    const content = generateNewsletterSource([
      programmeData('KH50_001', 'Matikan kandi'),
      programmeData('KH50_005', 'Käpistelyn kandi'),
    ])

    assert.strictEqual(content.split('\\addcontentsline{toc}{chapter}').length - 1, 2)
    assert.include(content, '\\chapter*{Matikan kandi - KH50\\_001}')
    assert.include(content, '\\chapter*{Käpistelyn kandi - KH50\\_005}')
    assert.notMatch(content, /^,\\chapter/m)
  })

  it('should reference one graph file per chart', () => {
    const content = generateNewsletterSource([programmeData('KH50_001', 'Matikan kandi')])

    assert.strictEqual(content.match(/\\includegraphics\[[^\]]*\]\{KH50_001-/g)?.length, 3)
  })

  it('should put each chart and the table on its own vertically centered page', () => {
    const pages = latexProgrammeTemplate(programmeData('KH50_001', 'Matikan kandi')).split('\\clearpage').slice(0, -1)

    assert.lengthOf(pages, 4)
    ;[
      'Accepted vs Graduated',
      'Close to graduation and cancelled',
      'Graduation times by graduation year',
      'Programmes graduates have continued to',
    ].forEach((title, index) => {
      assert.include(pages[index], `\\section{${title}}`)
      assert.match(pages[index], /\\vspace\*\{\\fill\}[\s\S]*\\vspace\*\{\\fill\}\s*$/)
    })
  })

  it('should keep all graduation times charts of a programme on the same page', () => {
    const content = generateNewsletterSource([
      { ...programmeData('MH50_001', 'Matikan maisteri'), comboGraduationTimes: graduationStats.graduationTimes },
    ])
    const graduationPage = content
      .split('\\clearpage')
      .find(page => page.includes('Graduation times by graduation year'))

    assert.include(graduationPage, '{MH50_001-average-graduation-combo}')
    assert.include(graduationPage, '{MH50_001-average-graduation}')
  })

  it('should center the charts horizontally', () => {
    const content = generateNewsletterSource([programmeData('KH50_001', 'Matikan kandi')])

    assert.strictEqual(content.match(/\\centering\\includegraphics/g)?.length, 3)
  })

  it('should escape LaTeX special characters', () => {
    assert.strictEqual(
      escapeLatex('A_B & 50% #1 $x {y} ~^\\'),
      'A\\_B \\& 50\\% \\#1 \\$x \\{y\\} \\textasciitilde{}\\textasciicircum{}\\textbackslash{}'
    )
  })

  it('should render programmes table rows', () => {
    const table = latexProgrammesBeforeOrAfter(programmeData('KH50_001', 'Matikan kandi').programmesBeforeOrAfter)

    assert.include(table, '\\begin{xltabular}{\\textwidth}{@{}l>{\\raggedright\\arraybackslash}X*{3}{l}@{}}')
    assert.include(table, 'MH50\\_001 & Matematiikan maisteri & 1 & 2 & 3 \\\\')
  })

  it('should stack academic years in table headers', () => {
    assert.strictEqual(latexYearHeader('2024 - 2025'), '\\shortstack[l]{2024 -\\\\2025}')
    assert.strictEqual(latexYearHeader('2025'), '2025')
  })

  it('should keep only the five latest years in the programmes table', () => {
    const table = withLatestTableYears(wideProgrammesBeforeOrAfter!)

    assert.deepEqual(table.titles, [
      'Code',
      'Programme',
      '2022 - 2023',
      '2023 - 2024',
      '2024 - 2025',
      '2025 - 2026',
      '2026 - 2027',
    ])
    assert.deepEqual(table.rows[0], [
      'MH50_001',
      'Matematiikan ja tilastotieteen maisteriohjelma',
      '22',
      '23',
      '24',
      '25',
      '26',
    ])
  })

  it('should drop programmes without students in the latest years from the programmes table', () => {
    const table = withLatestTableYears({
      direction: 'after',
      titles: ['Code', 'Programme', '2019', '2020', '2021', '2022', '2023', '2024'],
      rows: [
        ['MH50_001', 'Old', '5', '0', '0', '0', '0', '0'],
        ['MH50_009', 'Recent', '0', '0', '0', '0', '0', '1'],
      ],
    })

    assert.deepEqual(
      table.rows.map(([code]) => code),
      ['MH50_009']
    )
  })

  it('should place each title, introduction, chart and description in order', () => {
    const content = generateNewsletterSource([programmeData('KH50_001', 'Matikan kandi')])
    const order = [
      '\\section{Graduation times by graduation year}',
      'Graduation years are calendar years.',
      '{KH50_001-average-graduation}',
      'Periods of absence',
      '\\section{Programmes graduates have continued to}',
      'MH50\\_001 & Matematiikan maisteri',
      'table includes master programmes',
    ].map(text => content.indexOf(text))

    assert.notInclude(order, -1)
    assert.deepEqual(
      order,
      order.toSorted((a, b) => a - b)
    )
  })

  it('should make an empty programmes table stand out from the surrounding text', () => {
    assert.strictEqual(
      latexProgrammesBeforeOrAfter({ direction: 'after', titles: [], rows: [] }),
      '{\\large\\textbf{No students.}\\par}'
    )
  })

  it('should show no students instead of every empty chart', () => {
    const emptyGraduationTimes = { goal: 6, medians: [] }
    const programme = {
      ...programmeData('MH50_001', 'Matikan maisteri'),
      basicStats: { ...basicStats, years: [], graphStats: [] },
      graduationTimes: emptyGraduationTimes,
      comboGraduationTimes: emptyGraduationTimes,
      startingYearStats: { years: [], closeToGraduation: [], cancelled: [] },
    }
    const latex = latexProgrammeTemplate(programme)

    assert.strictEqual(latex.split('{\\large\\textbf{No students.}\\par}').length - 1, 4)
    assert.notInclude(latex, '\\includegraphics')
    assert.isEmpty(Object.keys(generateNewsletterCharts([programme])))
  })

  it('should show no students only for the empty one of two graduation times charts', () => {
    const programme = {
      ...programmeData('MH50_001', 'Matikan maisteri'),
      comboGraduationTimes: { goal: 6, medians: [] },
    }
    const latex = latexProgrammeTemplate(programme)

    assert.strictEqual(latex.split('{\\large\\textbf{No students.}\\par}').length - 1, 1)
    assert.include(latex, '{MH50_001-average-graduation}')
    assert.notInclude(latex, '{MH50_001-average-graduation-combo}')
    assert.sameMembers(Object.keys(generateNewsletterCharts([programme])), [
      'MH50_001-accepted-graduated.svg',
      'MH50_001-average-graduation.svg',
      'MH50_001-close-to-graduation.svg',
    ])
  })

  it('should omit programmes table when there is none', () => {
    assert.strictEqual(latexProgrammesBeforeOrAfter(null), '')
  })

  it('should render an SVG for each referenced graph', () => {
    const files = generateNewsletterCharts([programmeData('KH50_001', 'Matikan kandi')])

    assert.sameMembers(Object.keys(files), [
      'KH50_001-accepted-graduated.svg',
      'KH50_001-average-graduation.svg',
      'KH50_001-close-to-graduation.svg',
    ])
    for (const svg of Object.values(files)) {
      assert.match(svg, /^<svg/)
    }
  })
})
