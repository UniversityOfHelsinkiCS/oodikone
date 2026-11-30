import type { Newsletter } from '@oodikone/shared/models/kone'
import { NewsletterModel } from '../../models/kone'

import { generateNewsletterCharts, generateNewsletterPdf, generateNewsletterSource } from '../newsletter'
import { getNewsletterProgrammeData, NewsletterProgrammeData } from '../newsletter/data'

export type NewsletterPayload = Pick<Newsletter, 'title' | 'programmeCodes'>

export const getNewsletters = async (): Promise<Newsletter[]> => await NewsletterModel.findAll({ raw: true })

export const getNewsletter = async (id: number): Promise<Newsletter | null> =>
  await NewsletterModel.findByPk(id, { raw: true })

const isArrayNonNullable = <T>(arr: Array<T>): arr is Array<NonNullable<T>> => {
  if (arr.some(elem => elem === null || elem === undefined)) return false
  return true
}

export const createNewsletter = async (title: string, programmeCodes: string[]): Promise<Newsletter | null> => {
  const programmes: (NewsletterProgrammeData | null)[] = []
  await Promise.all(programmeCodes.map(async code => programmes.push(await getNewsletterProgrammeData(code))))

  if (!isArrayNonNullable(programmes)) throw Error('Programmes included incorrect programme code')

  const newsletter = { tex: generateNewsletterSource(programmes), files: generateNewsletterCharts(programmes) }

  const { pdf, time } = await generateNewsletterPdf(newsletter)
  if (!pdf || !time) return null
  const created = await NewsletterModel.create({ title, programmeCodes, pdf, generatedAt: time })

  return created.toJSON()
}

export const updateNewsletter = async (id: number, payload: NewsletterPayload): Promise<Newsletter | null> => {
  const newsletter = await NewsletterModel.findByPk(id)
  if (!newsletter) return null
  return (await newsletter.update(payload)).toJSON()
}

export const deleteNewsletter = async (id: number): Promise<boolean> =>
  (await NewsletterModel.destroy({ where: { id } })) > 0
