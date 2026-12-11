import { describe, it, assert } from 'vitest'

import {
  escapeLatex,
  generateNewsletterCharts,
  generateNewsletterSource,
  latexProgrammesBeforeOrAfter,
  latexYearHeader,
  withLatestTableYears,
} from '@/services/newsletter'
import { programmeData, wideProgrammesBeforeOrAfter } from './fixtures'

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

  it('should split a programme into two pages with the table at the bottom', () => {
    const content = generateNewsletterSource([programmeData('KH50_001', 'Matikan kandi')])
    const [firstPage, secondPage] = content.split('\\vfill\n\\clearpage')

    assert.include(firstPage, '\\section{Accepted vs Graduated}')
    assert.include(firstPage, '\\section{Close to graduation and cancelled}')
    assert.isAbove(
      secondPage.indexOf('\\section{Programmes graduates have continued to}'),
      secondPage.indexOf('\\section{Graduation times by graduation year}')
    )
    assert.isAbove(secondPage.indexOf('\\section{Graduation times by graduation year}'), -1)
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
