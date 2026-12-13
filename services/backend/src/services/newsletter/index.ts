import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import logger from '../../util/logger'
import {
  acceptedGraduatedOption,
  CHART_YEAR_COUNT,
  closeToGraduationCancelledOption,
  graduationTimesChartHeight,
  graduationTimesOption,
  hasAcceptedOrGraduated,
  hasCloseToGraduationOrCancelled,
  hasGraduationTimes,
  latestGraduationTimes,
  renderChart,
  withLatestStartingYears,
  withLatestYears,
} from './charts'
import { ProgrammesBeforeOrAfter, NewsletterProgrammeData } from './data'
import {
  acceptedGraduatedTexts,
  type ChartTexts,
  closeToGraduationTexts,
  graduationTimesCharts,
  type GraduationTimesChart,
  graduationTimesSectionTexts,
  programmesBeforeOrAfterTexts,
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
\\usepackage{enumitem}

\\setcounter{secnumdepth}{0}

\\begin{document}

\\noindent
\\begin{minipage}[b]{\\textwidth}
	\\parbox{.5\\textwidth}{
		Oodikone\\\\
		Helsingin yliopisto\\\\
		\\today\\\\
    Feedback: grp-toska@helsinki.fi\\\\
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

const latexNoStudents = '{\\large\\textbf{No students.}\\par}'

export const latexProgrammesBeforeOrAfter = (table: ProgrammesBeforeOrAfter | null) => {
  if (!table) return ''
  if (table.rows.length === 0) return latexNoStudents

  const [codeTitle, nameTitle, ...yearTitles] = table.titles
  const columns = `@{}l>{\\raggedright\\arraybackslash}X*{${yearTitles.length}}{l}@{}`
  const header = [escapeLatex(codeTitle), escapeLatex(nameTitle), ...yearTitles.map(latexYearHeader)].join(' & ')
  const rows = table.rows.map(row => `${row.map(escapeLatex).join(' & ')} \\\\`).join('\n')

  return `{\\footnotesize
\\setlength{\\tabcolsep}{3pt}
\\begin{xltabular}{\\textwidth}{${columns}}
\\toprule
${header} \\\\
\\midrule
\\endhead
${rows}
\\bottomrule
\\end{xltabular}
}`
}

const latexChart = (fileName: string, maxHeight: string) =>
  `{\\centering\\includegraphics[width=\\textwidth,height=${maxHeight},keepaspectratio]{${fileName}}\\par}`

const latexParagraphs = (...paragraphs: string[]) =>
  paragraphs
    .map(paragraph => paragraph.trim())
    .filter(Boolean)
    .join('\n\n')

const latexChartWithTexts = ({ introduction, description }: ChartTexts, chart: string) =>
  latexParagraphs(introduction, chart, description)

const latexChartSection = (texts: ChartTexts, chart: string) => `
\\section{${texts.title}}
${latexChartWithTexts(texts, chart)}
`

const graduationTimesFileName = (code: string, chart: GraduationTimesChart) => {
  const files = chartFileNames(code)
  return chart.isCombo ? files.comboGraduation : files.averageGraduation
}

const latexGraduationTimes = (programme: NewsletterProgrammeData) => {
  const charts = graduationTimesCharts(programme)
  const maxHeight = charts.length > 1 ? '0.25\\textheight' : '0.55\\textheight'
  const chartSections = charts.map(
    chart => `
\\textbf{${chart.texts.title}}\\par
${latexChartWithTexts(
  chart.texts,
  hasGraduationTimes(chart.graduationTimes)
    ? latexChart(graduationTimesFileName(programme.code, chart), maxHeight)
    : latexNoStudents
)}
`
  )
  return `
\\section{${graduationTimesSectionTexts.title}}
${graduationTimesSectionTexts.introduction}
${chartSections.join('\n\\medskip\n')}`
}

const latexCenteredPage = (content: string) => `
\\vspace*{1cm}
${content}
\\vspace*{\\fill}
\\clearpage
`

export const latexProgrammeTemplate = (programme: NewsletterProgrammeData) => {
  const name = escapeLatex(programme.name)
  const code = escapeLatex(programme.code)
  const files = chartFileNames(programme.code)

  const acceptedGraduated = latexChartSection(
    acceptedGraduatedTexts(programme.code),
    hasAcceptedOrGraduated(programme.basicStats)
      ? latexChart(files.acceptedGraduated, '0.4\\textheight')
      : latexNoStudents
  )
  const closeToGraduation = latexChartSection(
    closeToGraduationTexts(programme.code, programme.closeToGraduationCredits),
    hasCloseToGraduationOrCancelled(programme.startingYearStats)
      ? latexChart(files.closeToGraduation, '0.35\\textheight')
      : latexNoStudents
  )
  const averageGraduation = latexGraduationTimes(programme)
  const { programmesBeforeOrAfter: table } = programme
  const programmesBeforeOrAfter = table
    ? latexChartSection(
        programmesBeforeOrAfterTexts(programme.code, table.direction),
        latexProgrammesBeforeOrAfter(withLatestTableYears(table))
      )
    : ''

  const pages = [acceptedGraduated, closeToGraduation, averageGraduation, programmesBeforeOrAfter].filter(Boolean)

  return `
\\chapter*{${name} - ${code}}
\\addcontentsline{toc}{chapter}{${name}}
${pages.map(latexCenteredPage).join('')}`
}

/** Generates the LaTeX source for the newsletter */
export const generateNewsletterSource = (programmes: NewsletterProgrammeData[]) =>
  latexTemplate(programmes.map(latexProgrammeTemplate))

/** Renders the charts of each programme as SVG files keyed by file name */
export const generateNewsletterCharts = (programmes: NewsletterProgrammeData[]) => {
  const files: Record<string, string> = {}
  for (const programme of programmes) {
    const fileNames = chartFileNames(programme.code)
    if (hasAcceptedOrGraduated(programme.basicStats)) {
      files[`${fileNames.acceptedGraduated}.svg`] = renderChart(
        acceptedGraduatedOption(withLatestYears(programme.basicStats)),
        { width: CHART_WIDTH, height: 380 }
      )
    }
    for (const chart of graduationTimesCharts(programme)) {
      if (!hasGraduationTimes(chart.graduationTimes)) continue
      const graduationTimes = latestGraduationTimes(chart.graduationTimes)
      files[`${graduationTimesFileName(programme.code, chart)}.svg`] = renderChart(
        graduationTimesOption(graduationTimes),
        { width: CHART_WIDTH, height: graduationTimesChartHeight(graduationTimes.medians.length) }
      )
    }
    if (hasCloseToGraduationOrCancelled(programme.startingYearStats)) {
      files[`${fileNames.closeToGraduation}.svg`] = renderChart(
        closeToGraduationCancelledOption(withLatestStartingYears(programme.startingYearStats)),
        { width: CHART_WIDTH, height: 300 }
      )
    }
  }
  return files
}

class NewsletterBuildError extends Error {}

// OpenShift runs the container with an arbitrary UID whose HOME is not writable
const TECTONIC_CACHE_DIR = path.join(os.tmpdir(), 'oodikone-tectonic-cache')

const runBuildStep = (step: string, script: string, args: string[], cwd: string) => {
  try {
    return execFileSync(script, args, { cwd, stdio: 'pipe', env: { ...process.env, TECTONIC_CACHE_DIR } })
  } catch (error) {
    logCommandFailure(step, error, { buildDir: cwd })
    throw new NewsletterBuildError(`${step} failed`)
  }
}

export const NEWSLETTER_ASSETS_DIR = path.join(__dirname, 'assets')

type NewsletterFiles = { tex: string; files: Record<string, string> }

const compileNewsletter = async (buildDir: string, newsletter: NewsletterFiles) => {
  await writeFile(path.join(buildDir, 'newsletter.tex'), newsletter.tex)
  await copyFile(path.join(NEWSLETTER_ASSETS_DIR, 'toska.pdf'), path.join(buildDir, 'toska.pdf'))

  const conversionStartedAt = performance.now()
  const svgToPngScript = path.join(NEWSLETTER_ASSETS_DIR, 'svg-to-png.sh')
  await Promise.all(
    Object.entries(newsletter.files).map(async ([fileName, content]) => {
      await writeFile(path.join(buildDir, fileName), content)
      runBuildStep('Chart conversion to PNG', svgToPngScript, [path.basename(fileName, '.svg')], buildDir)
    })
  )
  logStage('charts converted to PNG', conversionStartedAt, { chartCount: Object.keys(newsletter.files).length })

  const compileStartedAt = performance.now()
  logStage('starting pdf compilation', compileStartedAt)
  const buildScript = path.join(NEWSLETTER_ASSETS_DIR, 'build.sh')
  const compileOutput = runBuildStep('LaTeX compilation', buildScript, ['newsletter'], buildDir)
  logStage('LaTeX compiled', compileStartedAt)
  logStageDebug('LaTeX compiler output', compileStartedAt, { output: outputTail(compileOutput.toString()) })

  return await readFile(path.join(buildDir, 'newsletter.pdf'))
}

export const generateNewsletterPdf = async (newsletter: NewsletterFiles) => {
  const time = now()
  let buildDir: string | undefined

  try {
    buildDir = await mkdtemp(path.join(os.tmpdir(), 'oodikone-newsletter-'))
    return { pdf: await compileNewsletter(buildDir, newsletter), time }
  } catch (error) {
    if (!(error instanceof NewsletterBuildError)) {
      logger.error({ message: 'Newsletter: PDF generation failed', error, meta: { buildDir } })
    }
    return { time: null, pdf: null }
  } finally {
    if (buildDir) await rm(buildDir, { recursive: true, force: true })
  }
}
