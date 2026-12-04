import { Router } from 'express'

import type { NewsletterInfo } from '@oodikone/shared/models/kone'
import {
  createNewsletter,
  deleteNewsletter,
  getNewsletter,
  getNewsletterPdf,
  getNewsletters,
  NewsletterPayload as NewsletterResBody,
  updateNewsletter,
} from '../services/newsletter/crud'
import { getDegreeProgrammesOfFaculty } from '../services/faculty/faculty'
import { CanError } from '@oodikone/shared/routes'
import { ApplicationError } from '../util/customErrors'
import logger from '../util/logger'

const router = Router()

type IdParams = { id: string }

router.get<never, NewsletterInfo[]>('/', async (_req, res) => {
  res.json(await getNewsletters())
})

router.get<{ code: string }, CanError<string[]>>('/faculties/:code/programmes', async (req, res) => {
  try {
    const programmes = await getDegreeProgrammesOfFaculty(req.params.code, true)
    return res.json(programmes.map(({ code }) => code))
  } catch (error) {
    if (error instanceof ApplicationError) return res.status(404).json({ error: 'Faculty not found' })
    throw error
  }
})

router.get<IdParams>('/:id/pdf', async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) return res.status(400).json({ error: 'Incorrect id' })

  const newsletter = await getNewsletterPdf(id)
  if (!newsletter) return res.status(404).end()
  return res
    .type('application/pdf')
    .set('Content-Disposition', `inline; filename="${encodeURIComponent(newsletter.title)}.pdf"`)
    .send(newsletter.pdf)
})

router.get<IdParams, CanError<NewsletterInfo>>('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) return res.status(400).json({ error: 'Incorrect id' }).end()

  const newsletter = await getNewsletter(id)
  if (!newsletter) return res.status(404).end()
  return res.json(newsletter)
})

router.post<never, CanError<NewsletterInfo>, NewsletterResBody>('/', async (req, res) => {
  const { title, programmeCodes } = req.body
  if (programmeCodes?.length === 0 || !title || title.length === 0) {
    return res.status(400).json({ error: 'Incorrect request body' })
  }

  // TODO: Why does this need to be cast to undefined?
  try {
    const created = (await createNewsletter(title, programmeCodes)) ?? undefined
    return res.status(201).json(created)
  } catch (error) {
    if (error instanceof Error) logger.error('Failed to create newsletter', { message: error?.message })
    return res.status(400).end()
  }
})

router.put<IdParams, CanError<NewsletterInfo>, NewsletterResBody>('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) return res.status(400).json({ error: 'Incorrect id' }).end()

  const newsletter = await updateNewsletter(Number(req.params.id), req.body)
  if (!newsletter) return res.status(404).end()
  return res.json(newsletter)
})

router.delete<IdParams>('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (isNaN(id)) return res.status(400).json({ error: 'Incorrect id' }).end()

  const deleted = await deleteNewsletter(Number(req.params.id))
  res.status(deleted ? 204 : 404).end()
})

export default router
