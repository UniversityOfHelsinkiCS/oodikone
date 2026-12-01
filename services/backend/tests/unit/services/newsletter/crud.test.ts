import { beforeEach, describe, it, assert, vi } from 'vitest'

import type { Newsletter } from '@oodikone/shared/models/kone'
import { NewsletterModel } from '@/models/kone'
import {
  createNewsletter,
  deleteNewsletter,
  getNewsletter,
  getNewsletters,
  updateNewsletter,
} from '@/services/newsletter/crud'
import { generateNewsletterPdf } from '@/services/newsletter'
import { getNewsletterProgrammesData } from '@/services/newsletter/data'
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
  getNewsletterProgrammesData: vi.fn(),
}))

vi.mock('@/services/newsletter', () => ({
  generateNewsletterSource: vi.fn(() => ''),
  generateNewsletterCharts: vi.fn(() => ({})),
  generateNewsletterPdf: vi.fn(),
}))

const generatedPdf = { pdf: Buffer.from('new pdf'), time: new Date('2026-12-01') }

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
    vi.mocked(getNewsletterProgrammesData).mockImplementation(codes =>
      Promise.resolve(codes.map(code => programmeData(code, code)))
    )
    vi.mocked(generateNewsletterPdf).mockResolvedValue(generatedPdf)
  })

  it('should list newsletters without their PDFs', async () => {
    model.findAll.mockResolvedValue([newsletter] as never)

    assert.deepEqual(await getNewsletters(), [newsletter])
    assert.deepEqual(model.findAll.mock.calls[0][0]?.attributes, { exclude: ['pdf'] })
  })

  it('should get a newsletter by id', async () => {
    model.findByPk.mockResolvedValue(newsletter as never)

    assert.deepEqual(await getNewsletter(1), newsletter)
  })

  it('should create a newsletter from programme data without returning the PDF', async () => {
    model.create.mockResolvedValue(modelInstance(newsletter))

    const created = await createNewsletter('Title', ['KH50_005'])

    assert.deepEqual(vi.mocked(getNewsletterProgrammesData).mock.calls, [[['KH50_005']]])
    assert.notProperty(created, 'pdf')
    assert.strictEqual(created?.title, newsletter.title)
  })

  it('should name unknown programme codes when creating a newsletter fails', async () => {
    vi.mocked(getNewsletterProgrammesData).mockResolvedValue([programmeData('KH50_005', 'Käpistely'), null, null])

    let error: unknown
    try {
      await createNewsletter('Title', ['KH50_005', 'NOPE_1', 'NOPE_2'])
    } catch (caught) {
      error = caught
    }
    assert.instanceOf(error, Error)
    assert.strictEqual(error.message, 'Unknown programme codes: NOPE_1, NOPE_2')
    assert.isEmpty(model.create.mock.calls)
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
