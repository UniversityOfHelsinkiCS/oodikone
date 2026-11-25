import { Router } from 'express'

import { generateNewsletterCharts, generateNewsletterSource } from '../services/newsletter'
import { getNewsletterProgrammeData, NewsletterProgrammeData } from '../services/newsletter/data'

const router = Router()

type NewsletterQuery = { programmes?: string }
type NewsletterResBody = { tex: string; files: Record<string, string> }

router.get<never, NewsletterResBody | { error: string }, never, NewsletterQuery>('/', async (req, res) => {
  const codes = (req.query.programmes ?? '')
    .split(',')
    .map(code => code.trim())
    .filter(Boolean)
  if (codes.length === 0) {
    return res.status(422).json({ error: 'Query parameter "programmes" is required' })
  }

  const programmes: NewsletterProgrammeData[] = []
  for (const code of codes) {
    programmes.push(await getNewsletterProgrammeData(code))
  }

  return res.json({ tex: generateNewsletterSource(programmes), files: generateNewsletterCharts(programmes) })
})

export default router
