import { describe, it, assert } from 'vitest'
import fs from 'node:fs/promises'

import { generateNewsletterSource, generateNewsletterFile, NEWSLETTER_FILE_PATH } from '@/services/newsletter'

void describe('LaTeX generator', () => {
  it('should generate LaTeX boilerplate correctly', () => {
    const content = generateNewsletterSource([])

    assert.include(content, '\\documentclass')
    assert.include(content, '\\begin{document}')
  })

  it('should generate programme template for each programme', () => {
    const content = generateNewsletterSource([
      { name: 'Matikan kandi', code: 'KH50_001' },
      { name: 'Käpistelyn kandi', code: 'KH50_005' },
    ])

    // Count of \chapters*
    assert.strictEqual(content.split('\\chapter*').length - 1, 2)

    assert.include(content, '\\chapter*{Matikan kandi')
    assert.include(content, 'KH50_001')

    assert.include(content, '\\chapter*{Käpistelyn kandi')
    assert.include(content, 'KH50_005')
  })

  it('should generate correct filenames', () => {
    const content = generateNewsletterSource([{ name: 'Matikan kandi', code: 'KH50_001' }])

    assert.strictEqual(content.split('\\includegraphics[width=\\textwidth]{KH50_001-').length - 1, 5)
  })

  it('should generate a file', async () => {
    try {
      await fs.rm(NEWSLETTER_FILE_PATH)
    } catch {
      /* NOTE: Trying to remove non-existent file fails */
    }

    const content = generateNewsletterSource([{ name: 'Matikan kandi', code: 'KH50_001' }])
    await generateNewsletterFile(content)

    assert.strictEqual(await fs.readFile(NEWSLETTER_FILE_PATH, { encoding: 'utf-8' }), content)
  })
})
