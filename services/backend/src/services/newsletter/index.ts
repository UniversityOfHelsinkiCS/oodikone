import logger from '@/util/logger'
import fs from 'node:fs/promises'

const latexTemplate = (programmes: string[]) => `
\\documentclass{report}

\\usepackage[a4paper, left=1cm, right=1cm, bottom=2cm, top=1cm]{geometry}
\\usepackage{graphicx}
\\usepackage[hidelinks]{hyperref}
\\usepackage{import}

\\setcounter{secnumdepth}{0}

\\begin{document}

\\noindent
\\begin{minipage}[b]{\\textwidth}
	\\parbox{.5\\textwidth}{
		Matemaattisten tieteiden kandiohjelma\\
		Helsingin yliopisto\\
		Matemaattis-luonnontieteellinen tiedekunta\\
		\\today\\
	}
\\hfill\\includegraphics[width=70pt]{toska.pdf}
\\hrule
\\end{minipage}

% No new page for ToC.
\\begingroup
\\let\\clearpage\\relax
\\tableofcontents % Rename to Degree programmes...
\\endgroup

${programmes.map(programme => programme)}

\\end{document}
`

export const latexProgrammeTemplate = (programme: Programme) => `
\\chapter*{${programme.name} - ${programme.code}}
\\addcontentsline{toc}{chapter}{${programme.name}}

\\section{Accepted vs Graduated}
\\includegraphics[width=\\textwidth]{${programme.code}-accepted-graduated}

\\section{Average graduation times by graduation year}
\\includegraphics[width=\\textwidth]{${programme.code}-average-graduation}

\\section{Programmes after graduation}
\\includegraphics[width=\\textwidth]{${programme.code}-after-graduation}

\\section{Previous programme}
\\includegraphics[width=\\textwidth]{${programme.code}-previous-programme}

\\section{Close to graduation and cancelled}
\\includegraphics[width=\\textwidth]{${programme.code}-close-to-graduation}
`

export const generateProgrammeLatexTemplate = (programme: Programme) => {
  const content = latexProgrammeTemplate(programme)
  return content
}

type Programme = { name: string; code: string }

/** Generates the LaTeX source for the newsletter */
export const generateNewsletterSource = (programmes: Programme[]) => {
  const programmeLatex = programmes.map(programme => generateProgrammeLatexTemplate(programme))
  const content = latexTemplate(programmeLatex)
  return content
}

export const NEWSLETTER_FILE_PATH = __dirname + '/newsletter.tex'

/** Saves the given source to ./src/services/newsletter/newsletter.tex */
export const generateNewsletterFile = async (source: string) => {
  try {
    await fs.writeFile(__dirname + '/newsletter.tex', source)
  } catch (error) {
    logger.error('Error writing file newsletter.tex to ' + __dirname + '/newsletter.tex', { error })
    throw error
  }
}
