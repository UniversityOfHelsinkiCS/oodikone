import type { Newsletter, NewsletterInfo } from '@oodikone/shared/models/kone'
import { omitKeys } from '@oodikone/shared/util'
import { NewsletterModel } from '../../models/kone'

import { generateNewsletterCharts, generateNewsletterPdf, generateNewsletterSource } from '../newsletter'
import { getNewsletterProgrammesData } from '../newsletter/data'
import { logStage, logWarning } from '../newsletter/logging'

export type NewsletterPayload = Pick<Newsletter, 'title' | 'programmeCodes'>

const withoutPdf = { exclude: ['pdf'] }

export const getNewsletters = async (): Promise<NewsletterInfo[]> =>
  await NewsletterModel.findAll({ raw: true, attributes: withoutPdf })

export const getNewsletter = async (id: number): Promise<NewsletterInfo | null> =>
  await NewsletterModel.findByPk(id, { raw: true, attributes: withoutPdf })

export const getNewsletterPdf = async (id: number): Promise<Pick<Newsletter, 'title' | 'pdf'> | null> =>
  await NewsletterModel.findByPk(id, { raw: true, attributes: ['title', 'pdf'] })

const BYTES_IN_KB = 1024

const buildNewsletterPdf = async (programmeCodes: string[]) => {
  const startedAt = performance.now()
  logStage('generation started', startedAt, { programmeCount: programmeCodes.length, programmeCodes })

  const programmes = await getNewsletterProgrammesData(programmeCodes)
  const invalidCodes = programmeCodes.filter((_code, index) => !programmes[index])
  if (invalidCodes.length) {
    logWarning('unknown programme codes', { invalidCodes })
    throw Error(`Unknown programme codes: ${invalidCodes.join(', ')}`)
  }
  const validProgrammes = programmes.filter(programme => programme !== null)
  logStage('programme data loaded', startedAt)

  const newsletter = {
    tex: generateNewsletterSource(validProgrammes),
    files: generateNewsletterCharts(validProgrammes),
  }
  logStage('LaTeX source and charts generated', startedAt, { chartCount: Object.keys(newsletter.files).length })

  const { pdf, time } = await generateNewsletterPdf(newsletter)
  if (!pdf || !time) return null
  logStage('generation finished', startedAt, { pdfSizeKb: Math.round(pdf.length / BYTES_IN_KB) })
  return { pdf, generatedAt: time }
}

export const createNewsletter = async (title: string, programmeCodes: string[]): Promise<NewsletterInfo | null> => {
  const built = await buildNewsletterPdf(programmeCodes)
  if (!built) return null
  const created = await NewsletterModel.create({ title, programmeCodes, ...built })

  return omitKeys(created.toJSON<Newsletter>(), ['pdf'])
}

export const updateNewsletter = async (id: number, payload: NewsletterPayload): Promise<NewsletterInfo | null> => {
  const newsletter = await NewsletterModel.findByPk(id, { attributes: withoutPdf })
  if (!newsletter) return null
  return omitKeys((await newsletter.update(payload)).toJSON<Newsletter>(), ['pdf'])
}

export const deleteNewsletter = async (id: number): Promise<boolean> =>
  (await NewsletterModel.destroy({ where: { id } })) > 0
