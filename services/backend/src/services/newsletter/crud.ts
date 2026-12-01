import type { Newsletter } from '@oodikone/shared/models/kone'
import { NewsletterModel } from '../../models/kone'

import { generateNewsletterCharts, generateNewsletterPdf, generateNewsletterSource } from '../newsletter'
import { getNewsletterProgrammeData } from '../newsletter/data'

export type NewsletterPayload = Pick<Newsletter, 'title' | 'programmeCodes'>

export const getNewsletters = async (): Promise<Newsletter[]> => await NewsletterModel.findAll({ raw: true })

export const getNewsletter = async (id: number): Promise<Newsletter | null> =>
  await NewsletterModel.findByPk(id, { raw: true })

const isArrayNonNullable = <T>(arr: Array<T>): arr is Array<NonNullable<T>> => {
  if (arr.some(elem => elem === null || elem === undefined)) return false
  return true
}

const buildNewsletterPdf = async (programmeCodes: string[]) => {
  const programmes = await Promise.all(programmeCodes.map(code => getNewsletterProgrammeData(code)))

  if (!isArrayNonNullable(programmes)) throw Error('Programmes included incorrect programme code')

  const newsletter = { tex: generateNewsletterSource(programmes), files: generateNewsletterCharts(programmes) }

  const { pdf, time } = await generateNewsletterPdf(newsletter)
  if (!pdf || !time) return null
  return { pdf, generatedAt: time }
}

export const createNewsletter = async (title: string, programmeCodes: string[]): Promise<Newsletter | null> => {
  const built = await buildNewsletterPdf(programmeCodes)
  if (!built) return null
  const created = await NewsletterModel.create({ title, programmeCodes, ...built })

  return created.toJSON()
}

export const regenerateNewsletter = async (id: number): Promise<Newsletter | null> => {
  const newsletter = await NewsletterModel.findByPk(id)
  if (!newsletter) return null
  const built = await buildNewsletterPdf(newsletter.programmeCodes)
  if (!built) throw Error('Generating the newsletter PDF failed')
  return (await newsletter.update(built)).toJSON()
}

export const updateNewsletter = async (id: number, payload: NewsletterPayload): Promise<Newsletter | null> => {
  const newsletter = await NewsletterModel.findByPk(id)
  if (!newsletter) return null
  return (await newsletter.update(payload)).toJSON()
}

export const deleteNewsletter = async (id: number): Promise<boolean> =>
  (await NewsletterModel.destroy({ where: { id } })) > 0
