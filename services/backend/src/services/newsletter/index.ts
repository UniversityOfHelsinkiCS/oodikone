import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import logger from '../../util/logger'
import {
  acceptedGraduatedOption,
  closeToGraduationCancelledOption,
  graduationTimesChartHeight,
  graduationTimesOption,
  renderChart,
} from './charts'
import { ProgrammesBeforeOrAfter, ProgrammesBeforeOrAfterDirection, NewsletterProgrammeData } from './data'
import { now } from '@/util/clock'

const CHART_WIDTH = 900

const latexSpecialCharacters: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
}

export const escapeLatex = (text: string) => text.replace(/[\\&%$#_{}~^]/g, char => latexSpecialCharacters[char])

const latexTemplate = (programmes: string[]) => `
\\documentclass{report}

\\usepackage[a4paper, left=1cm, right=1cm, bottom=2cm, top=1cm]{geometry}
\\usepackage{graphicx}
\\usepackage[hidelinks]{hyperref}
\\usepackage{booktabs}
\\usepackage{xltabular}

\\graphicspath{{../}}

\\setcounter{secnumdepth}{0}

\\begin{document}

\\noindent
\\begin{minipage}[b]{\\textwidth}
	\\parbox{.5\\textwidth}{
		Oodikone\\\\
		Helsingin yliopisto\\\\
		\\today\\\\
	}
\\hfill\\includegraphics[width=70pt]{toska.pdf}
\\hrule
\\end{minipage}

% No new page for ToC.
\\begingroup
\\let\\clearpage\\relax
\\tableofcontents
\\endgroup

${programmes.join('\n')}

\\end{document}
`

export const chartFileNames = (code: string) => ({
  acceptedGraduated: `${code}-accepted-graduated`,
  averageGraduation: `${code}-average-graduation`,
  closeToGraduation: `${code}-close-to-graduation`,
})

const programmesBeforeOrAfterHeadings: Record<ProgrammesBeforeOrAfterDirection, string> = {
  after: 'Programmes graduates have continued to',
  before: 'Programmes students have come from',
}

const academicYearPattern = /^(\d{4}) - (\d{4})$/

export const latexYearHeader = (year: string) => {
  const academicYear = academicYearPattern.exec(year)
  if (!academicYear) return escapeLatex(year)
  return `\\shortstack[l]{${academicYear[1]} -\\\\${academicYear[2]}}`
}

export const latexProgrammesBeforeOrAfter = (table: ProgrammesBeforeOrAfter | null) => {
  if (!table) return ''
  const heading = programmesBeforeOrAfterHeadings[table.direction]
  if (table.rows.length === 0) return `\\section{${heading}}\nNo students.\n`

  const [codeTitle, nameTitle, ...yearTitles] = table.titles
  const columns = `@{}l>{\\raggedright\\arraybackslash}X*{${yearTitles.length}}{l}@{}`
  const header = [escapeLatex(codeTitle), escapeLatex(nameTitle), ...yearTitles.map(latexYearHeader)].join(' & ')
  const rows = table.rows.map(row => `${row.map(escapeLatex).join(' & ')} \\\\`).join('\n')

  return `
\\section{${heading}}
{\\footnotesize
\\setlength{\\tabcolsep}{3pt}
\\begin{xltabular}{\\textwidth}{${columns}}
\\toprule
${header} \\\\
\\midrule
\\endhead
${rows}
\\bottomrule
\\end{xltabular}
}
`
}

const latexChartSection = (heading: string, fileName: string, maxHeight: string) => `
\\section{${heading}}
\\includegraphics[width=\\textwidth,height=${maxHeight},keepaspectratio]{${fileName}}
`

const pageBreak = '\n\\vfill\n\\clearpage\n'
const evenSpace = '\n\\vfill\n'

export const latexProgrammeTemplate = (programme: NewsletterProgrammeData) => {
  const name = escapeLatex(programme.name)
  const code = escapeLatex(programme.code)
  const files = chartFileNames(programme.code)

  const acceptedGraduated = latexChartSection('Accepted vs Graduated', files.acceptedGraduated, '0.3\\textheight')
  const closeToGraduation = latexChartSection(
    'Close to graduation and cancelled',
    files.closeToGraduation,
    '0.22\\textheight'
  )
  const averageGraduation = latexChartSection(
    'Graduation times by graduation year',
    files.averageGraduation,
    '0.55\\textheight'
  )
  const programmesBeforeOrAfter = latexProgrammesBeforeOrAfter(programme.programmesBeforeOrAfter)

  const pages = [[acceptedGraduated, closeToGraduation], [averageGraduation, programmesBeforeOrAfter].filter(Boolean)]

  return `
\\chapter*{${name} - ${code}}
\\addcontentsline{toc}{chapter}{${name}}
${pages.map(sections => sections.join(evenSpace)).join(pageBreak)}${pageBreak}`
}

/** Generates the LaTeX source for the newsletter */
export const generateNewsletterSource = (programmes: NewsletterProgrammeData[]) =>
  latexTemplate(programmes.map(latexProgrammeTemplate))

/** Renders the charts of each programme as SVG files keyed by file name */
export const generateNewsletterCharts = (programmes: NewsletterProgrammeData[]) => {
  const files: Record<string, string> = {}
  for (const programme of programmes) {
    const fileNames = chartFileNames(programme.code)
    const graduationTimes = programme.graduationTimesByCalendarYear
    files[`${fileNames.acceptedGraduated}.svg`] = renderChart(acceptedGraduatedOption(programme.basicStats), {
      width: CHART_WIDTH,
      height: 380,
    })
    files[`${fileNames.averageGraduation}.svg`] = renderChart(graduationTimesOption(graduationTimes), {
      width: CHART_WIDTH,
      height: graduationTimesChartHeight(graduationTimes.medians.length),
    })
    files[`${fileNames.closeToGraduation}.svg`] = renderChart(
      closeToGraduationCancelledOption({
        closeToGraduation: programme.closeToGraduation,
        cancelled: programme.cancelled.count,
        cancelledYear: programme.cancelled.year,
      }),
      { width: CHART_WIDTH, height: 280 }
    )
  }
  return files
}

export const NEWSLETTER_FILE_PATH = __dirname + '/newsletter.tex'

export const generateNewsletterPdf = async (newsletter: { tex: string; files: Record<string, string> }) => {
  const time = now()
  const newsletterBuildDir = path.join(__dirname, '/build')
  const newsletterDir = path.join(newsletterBuildDir, time.toISOString())

  try {
    await mkdir(newsletterDir)
    await writeFile(path.join(newsletterDir, 'newsletter.tex'), newsletter.tex)

    await Promise.all(
      Object.entries(newsletter.files).map(async ([fileName, content]) => {
        await writeFile(path.join(newsletterDir, fileName), content)
        execFileSync('../svg-to-png.sh', [path.basename(fileName, '.svg')], { cwd: newsletterDir, stdio: 'inherit' })
      })
    )
    execFileSync('../build.sh', ['newsletter'], { cwd: newsletterDir, stdio: 'inherit' })

    const pdf = await readFile(path.join(newsletterDir, 'newsletter.pdf'))

    return { pdf, time }
  } catch (error) {
    if (error instanceof Error) logger.error('Generating newsletter failed:', { message: error.message })
    return { time: null, pdf: null }
  } finally {
    await rm(newsletterDir, { recursive: true, force: true })
  }
}

/** Saves the given source to ./src/services/newsletter/newsletter.tex */
export const generateNewsletterFile = async (source: string) => {
  try {
    await writeFile(NEWSLETTER_FILE_PATH, source)
  } catch (error) {
    logger.error('Error writing file newsletter.tex to ' + NEWSLETTER_FILE_PATH, { error })
    throw error
  }
}
