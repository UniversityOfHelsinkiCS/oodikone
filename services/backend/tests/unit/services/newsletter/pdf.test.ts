import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, it, assert } from 'vitest'

import { generateNewsletterCharts, generateNewsletterSource } from '@/services/newsletter'
import {
  closeBasicStats,
  programmeData,
  wideGraduationTimesByCalendarYear,
  wideProgrammesBeforeOrAfter,
} from './fixtures'

const isInstalled = (command: string) => {
  try {
    execFileSync('which', [command], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

const canCompile = isInstalled('tectonic') && (isInstalled('magick') || isInstalled('convert'))
const buildDir = path.resolve(__dirname, '../../../../src/services/newsletter/build')
const logoPath = path.join(buildDir, 'toska.pdf')
const svgToPngScript = path.join(buildDir, 'svg-to-png.sh')

void describe('Newsletter PDF', () => {
  // Set NEWSLETTER_OUTPUT_DIR to keep the generated example PDF
  it.skipIf(!canCompile)(
    'should compile an example newsletter PDF',
    async () => {
      const outputDir =
        process.env.NEWSLETTER_OUTPUT_DIR ?? (await fs.mkdtemp(path.join(os.tmpdir(), 'oodikone-newsletter-')))
      await fs.mkdir(outputDir, { recursive: true })

      const programmes = [
        {
          ...programmeData('KH50_001', 'Matemaattisten tieteiden kandiohjelma'),
          graduationTimesByCalendarYear: wideGraduationTimesByCalendarYear,
          programmesBeforeOrAfter: wideProgrammesBeforeOrAfter,
        },
        {
          ...programmeData('MH50_001', 'Matematiikan ja tilastotieteen maisteriohjelma'),
          basicStats: closeBasicStats,
          graduationTimesByCalendarYear: wideGraduationTimesByCalendarYear,
          comboGraduationTimesByCalendarYear: wideGraduationTimesByCalendarYear,
          closeToGraduationCredits: 70,
          programmesBeforeOrAfter: null,
        },
      ]
      await fs.writeFile(path.join(outputDir, 'newsletter.tex'), generateNewsletterSource(programmes))
      await fs.copyFile(logoPath, path.join(outputDir, 'toska.pdf'))
      for (const [fileName, svg] of Object.entries(generateNewsletterCharts(programmes))) {
        const svgPath = path.join(outputDir, fileName)
        await fs.writeFile(svgPath, svg)
        execFileSync(svgToPngScript, [path.basename(fileName, '.svg')], { cwd: outputDir })
      }

      execFileSync('tectonic', ['-X', 'compile', '--keep-logs', 'newsletter.tex'], { cwd: outputDir, stdio: 'ignore' })

      const pdf = await fs.readFile(path.join(outputDir, 'newsletter.pdf'))
      assert.strictEqual(pdf.subarray(0, 5).toString(), '%PDF-')

      const log = await fs.readFile(path.join(outputDir, 'newsletter.log'), 'utf-8')
      assert.notInclude(log, 'Overfull \\hbox')
    },
    120_000
  )
})
