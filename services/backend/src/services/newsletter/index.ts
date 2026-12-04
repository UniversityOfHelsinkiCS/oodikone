import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import logger from '../../util/logger'
import {
  acceptedGraduatedOption,
  CHART_YEAR_COUNT,
  closeToGraduationCancelledOption,
  graduationTimesChartHeight,
  graduationTimesOption,
  latestGraduationTimes,
  renderChart,
  withLatestYears,
} from './charts'
import { ProgrammesBeforeOrAfter, ProgrammesBeforeOrAfterDirection, NewsletterProgrammeData } from './data'
import {
  acceptedGraduatedDescription,
  closeToGraduationDescription,
  graduationTimesCharts,
  type GraduationTimesChart,
  programmesBeforeOrAfterDescription,
} from './descriptions'
import { now } from '../../util/clock'

import { escapeLatex } from './latex'
import { logCommandFailure, logStage, logStageDebug, outputTail } from './logging'

export { escapeLatex }

const CHART_WIDTH = 900

const latexTemplate = (programmes: string[]) => `
\\documentclass{report}

\\usepackage[a4paper, left=1cm, right=1cm, bottom=2cm, top=1cm]{geometry}
\\usepackage{graphicx}
\\usepackage[colorlinks, linkcolor=black, urlcolor=blue]{hyperref}
\\usepackage{parskip}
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
  comboGraduation: `${code}-average-graduation-combo`,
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

const NAME_COLUMN_COUNT = 2

/** Keeps the latest year columns and drops programmes without students in them */
export const withLatestTableYears = (table: ProgrammesBeforeOrAfter): ProgrammesBeforeOrAfter => {
  const latestColumns = <T>(cells: T[]) => [
    ...cells.slice(0, NAME_COLUMN_COUNT),
    ...cells.slice(NAME_COLUMN_COUNT).slice(-CHART_YEAR_COUNT),
  ]
  return {
    ...table,
    titles: latestColumns(table.titles),
    rows: table.rows.map(latestColumns).filter(row => row.slice(NAME_COLUMN_COUNT).some(count => Number(count) > 0)),
  }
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

const latexChart = (fileName: string, maxHeight: string) =>
  `\\includegraphics[width=\\textwidth,height=${maxHeight},keepaspectratio]{${fileName}}`

const latexChartSection = (heading: string, fileName: string, maxHeight: string, description: string) => `
\\section{${heading}}
${latexChart(fileName, maxHeight)}

${description}`

const graduationTimesFileName = (code: string, chart: GraduationTimesChart) => {
  const files = chartFileNames(code)
  return chart.isCombo ? files.comboGraduation : files.averageGraduation
}

const latexGraduationTimes = (programme: NewsletterProgrammeData) => {
  const charts = graduationTimesCharts(programme)
  const maxHeight = charts.length > 1 ? '0.36\\textheight' : '0.5\\textheight'
  const chartSections = charts.map(
    chart => `
\\textbf{${chart.heading}}\\par
${latexChart(graduationTimesFileName(programme.code, chart), maxHeight)}

${chart.description}
`
  )
  return `
\\section{Graduation times by graduation year}
Graduation years are calendar years.
${chartSections.join('\n\\medskip\n')}`
}

const pageBreak = '\n\\vfill\n\\clearpage\n'
const evenSpace = '\n\\vfill\n'

export const latexProgrammeTemplate = (programme: NewsletterProgrammeData) => {
  const name = escapeLatex(programme.name)
  const code = escapeLatex(programme.code)
  const files = chartFileNames(programme.code)

  const acceptedGraduated = latexChartSection(
    'Accepted vs Graduated',
    files.acceptedGraduated,
    '0.24\\textheight',
    acceptedGraduatedDescription(programme.code)
  )
  const closeToGraduation = latexChartSection(
    'Close to graduation and cancelled',
    files.closeToGraduation,
    '0.16\\textheight',
    closeToGraduationDescription(programme.code, programme.closeToGraduationCredits)
  )
  const averageGraduation = latexGraduationTimes(programme)
  const { programmesBeforeOrAfter: table } = programme
  const programmesBeforeOrAfter = table
    ? latexProgrammesBeforeOrAfter(withLatestTableYears(table)) +
      programmesBeforeOrAfterDescription(programme.code, table.direction)
    : ''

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
    files[`${fileNames.acceptedGraduated}.svg`] = renderChart(
      acceptedGraduatedOption(withLatestYears(programme.basicStats)),
      {
        width: CHART_WIDTH,
        height: 380,
      }
    )
    for (const chart of graduationTimesCharts(programme)) {
      const graduationTimes = latestGraduationTimes(chart.graduationTimes)
      files[`${graduationTimesFileName(programme.code, chart)}.svg`] = renderChart(
        graduationTimesOption(graduationTimes),
        { width: CHART_WIDTH, height: graduationTimesChartHeight(graduationTimes.medians.length) }
      )
    }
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

class NewsletterBuildError extends Error {}

const runBuildStep = (step: string, script: string, args: string[], cwd: string) => {
  try {
    return execFileSync(script, args, { cwd, stdio: 'pipe' })
  } catch (error) {
    logCommandFailure(step, error, { buildDir: cwd })
    throw new NewsletterBuildError(`${step} failed`)
  }
}

export const generateNewsletterPdf = async (newsletter: { tex: string; files: Record<string, string> }) => {
  const time = now()
  const newsletterBuildDir = path.join(__dirname, '/build')
  const newsletterDir = path.join(newsletterBuildDir, time.toISOString())

  try {
    await mkdir(newsletterDir)
    await writeFile(path.join(newsletterDir, 'newsletter.tex'), newsletter.tex)

    const conversionStartedAt = performance.now()
    await Promise.all(
      Object.entries(newsletter.files).map(async ([fileName, content]) => {
        await writeFile(path.join(newsletterDir, fileName), content)
        runBuildStep('Chart conversion to PNG', '../svg-to-png.sh', [path.basename(fileName, '.svg')], newsletterDir)
      })
    )
    logStage('charts converted to PNG', conversionStartedAt, { chartCount: Object.keys(newsletter.files).length })

    const compileStartedAt = performance.now()
    const compileOutput = runBuildStep('LaTeX compilation', '../build.sh', ['newsletter'], newsletterDir)
    logStage('LaTeX compiled', compileStartedAt)
    logStageDebug('LaTeX compiler output', compileStartedAt, { output: outputTail(compileOutput.toString()) })

    const pdf = await readFile(path.join(newsletterDir, 'newsletter.pdf'))

    return { pdf, time }
  } catch (error) {
    if (!(error instanceof NewsletterBuildError)) {
      logger.error({ message: 'Newsletter: PDF generation failed', error, meta: { buildDir: newsletterDir } })
    }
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
