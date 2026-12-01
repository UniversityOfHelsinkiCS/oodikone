import { beforeEach, describe, it, assert, vi } from 'vitest'

import type { Newsletter } from '@oodikone/shared/models/kone'
import { NewsletterModel } from '@/models/kone'
import {
  createNewsletter,
  deleteNewsletter,
  getNewsletter,
  getNewsletters,
  regenerateNewsletter,
  updateNewsletter,
} from '@/services/newsletter/crud'
import { generateNewsletterPdf } from '@/services/newsletter'
import { getNewsletterProgrammeData } from '@/services/newsletter/data'
import { programmeData } from './fixtures'

vi.mock('@/models/kone', async importOriginal => ({
  ...(await importOriginal<object>()),
  NewsletterModel: {
    findAll: vi.fn(),
    findByPk: vi.fn(),
    create: vi.fn(),
    destroy: vi.fn(),
  },
}))

vi.mock('@/services/newsletter/data', () => ({
  getNewsletterProgrammeData: vi.fn(),
}))

vi.mock('@/services/newsletter', () => ({
  generateNewsletterSource: vi.fn(() => ''),
  generateNewsletterCharts: vi.fn(() => ({})),
  generateNewsletterPdf: vi.fn(),
}))

const regeneratedPdf = { pdf: Buffer.from('new pdf'), time: new Date('2026-12-01') }

const model = vi.mocked(NewsletterModel)

const newsletter: Newsletter = {
  id: 1,
  title: 'Title',
  programmeCodes: ['KH50_005'],
  pdf: Buffer.from('pdf'),
  generatedAt: new Date('2026-01-01'),
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
}

const modelInstance = (values: Newsletter) => ({
  ...values,
  toJSON: () => values,
  update: (payload: Partial<Newsletter>) => Promise.resolve(modelInstance({ ...values, ...payload })),
})

describe('Newsletter CRUD service', { concurrent: false }, () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(getNewsletterProgrammeData).mockImplementation(code => Promise.resolve(programmeData(code, code)))
    vi.mocked(generateNewsletterPdf).mockResolvedValue(regeneratedPdf)
  })

  it('should list newsletters', async () => {
    model.findAll.mockResolvedValue([newsletter] as never)

    assert.deepEqual(await getNewsletters(), [newsletter])
  })

  it('should get a newsletter by id', async () => {
    model.findByPk.mockResolvedValue(newsletter as never)

    assert.deepEqual(await getNewsletter(1), newsletter)
  })

  it('should create a newsletter from programme data', async () => {
    model.create.mockResolvedValue(modelInstance(newsletter))

    const created = await createNewsletter('Title', ['KH50_005'])

    assert.deepEqual(vi.mocked(getNewsletterProgrammeData).mock.calls, [['KH50_005']])
    assert.deepEqual(created, newsletter)
  })

  it('should regenerate the PDF of a newsletter from its programmes', async () => {
    model.findByPk.mockResolvedValue(modelInstance(newsletter) as never)

    const regenerated = await regenerateNewsletter(1)

    assert.deepEqual(vi.mocked(getNewsletterProgrammeData).mock.calls, [['KH50_005']])
    assert.deepEqual(regenerated?.pdf, regeneratedPdf.pdf)
    assert.deepEqual(regenerated?.generatedAt, regeneratedPdf.time)
    assert.strictEqual(regenerated?.title, newsletter.title)
  })

  it('should return null when regenerating a missing newsletter', async () => {
    model.findByPk.mockResolvedValue(null)

    assert.isNull(await regenerateNewsletter(1))
  })

  it('should throw when regenerating the PDF fails', async () => {
    model.findByPk.mockResolvedValue(modelInstance(newsletter) as never)
    vi.mocked(generateNewsletterPdf).mockResolvedValue({ pdf: null, time: null })

    let error: unknown
    try {
      await regenerateNewsletter(1)
    } catch (caught) {
      error = caught
    }
    assert.instanceOf(error, Error)
  })

  it('should update a newsletter', async () => {
    model.findByPk.mockResolvedValue(modelInstance(newsletter) as never)

    const updated = await updateNewsletter(1, { title: 'New title', programmeCodes: ['KH50_005'] })

    assert.strictEqual(updated?.title, 'New title')
  })

  it('should return null when updating a missing newsletter', async () => {
    model.findByPk.mockResolvedValue(null)

    assert.isNull(await updateNewsletter(1, { title: 'Title', programmeCodes: [] }))
  })

  it('should report whether a newsletter was deleted', async () => {
    model.destroy.mockResolvedValueOnce(1).mockResolvedValueOnce(0)

    assert.isTrue(await deleteNewsletter(1))
    assert.isFalse(await deleteNewsletter(1))
  })
})
