import type { Newsletter, NewsletterInfo } from '@oodikone/shared/models/kone'
import { omitKeys } from '@oodikone/shared/util'
import { NewsletterModel } from '../../models/kone'

import { generateNewsletterCharts, generateNewsletterPdf, generateNewsletterSource } from '../newsletter'
import { getNewsletterProgrammesData } from '../newsletter/data'

export type NewsletterPayload = Pick<Newsletter, 'title' | 'programmeCodes'>

const withoutPdf = { exclude: ['pdf'] }

export const getNewsletters = async (): Promise<NewsletterInfo[]> =>
  await NewsletterModel.findAll({ raw: true, attributes: withoutPdf })

export const getNewsletter = async (id: number): Promise<NewsletterInfo | null> =>
  await NewsletterModel.findByPk(id, { raw: true, attributes: withoutPdf })

export const getNewsletterPdf = async (id: number): Promise<Pick<Newsletter, 'title' | 'pdf'> | null> =>
  await NewsletterModel.findByPk(id, { raw: true, attributes: ['title', 'pdf'] })

const isArrayNonNullable = <T>(arr: Array<T>): arr is Array<NonNullable<T>> => {
  if (arr.some(elem => elem === null || elem === undefined)) return false
  return true
}

const buildNewsletterPdf = async (programmeCodes: string[]) => {
  const programmes = await getNewsletterProgrammesData(programmeCodes)

  if (!isArrayNonNullable(programmes)) throw Error('Programmes included incorrect programme code')

  const newsletter = { tex: generateNewsletterSource(programmes), files: generateNewsletterCharts(programmes) }

  const { pdf, time } = await generateNewsletterPdf(newsletter)
  if (!pdf || !time) return null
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
