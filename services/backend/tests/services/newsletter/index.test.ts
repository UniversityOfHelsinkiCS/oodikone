import { describe, it, beforeAll, assert } from 'vitest'

import { initializeDatabaseConnection } from '@/database/connection'
import { generateNewsletterCharts, generateNewsletterSource } from '@/services/newsletter'
import { getNewsletterProgrammesData } from '@/services/newsletter/data'

void describe('Newsletter', () => {
  beforeAll(async () => {
    await initializeDatabaseConnection()
  })

  it('should return LaTeX source and graphs of the programme', async () => {
    const programmes = [(await getNewsletterProgrammesData(['KH50_001']))[0]!]
    const tex = generateNewsletterSource(programmes)
    const files = generateNewsletterCharts(programmes)

    assert.include(tex, '\\begin{document}')
    assert.include(tex, '\\addcontentsline{toc}{chapter}{')
    assert.include(tex, 'KH50\\_001')
    assert.sameMembers(Object.keys(files), [
      'KH50_001-accepted-graduated.svg',
      'KH50_001-average-graduation.svg',
      'KH50_001-close-to-graduation.svg',
    ])
  }, 60_000)

  it('should return only graphs that have data', async () => {
    const programmes = [(await getNewsletterProgrammesData(['KH50_005']))[0]!]
    const tex = generateNewsletterSource(programmes)
    const files = generateNewsletterCharts(programmes)

    assert.include(tex, '\\begin{document}')
    assert.include(tex, '\\addcontentsline{toc}{chapter}{')
    assert.include(tex, 'KH50\\_005')
    assert.sameMembers(Object.keys(files), ['KH50_005-accepted-graduated.svg'])
    assert.notSameDeepMembers(Object.keys(files), [
      'KH50_005-average-graduation.svg',
      'KH50_005-close-to-graduation.svg',
    ])
  }, 60_000)
})
