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
import { getNewsletterProgrammeData } from '@/services/newsletter/data'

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
  toJSON: () => values,
  update: (payload: Partial<Newsletter>) => Promise.resolve(modelInstance({ ...values, ...payload })),
})

describe('Newsletter CRUD service', { concurrent: false }, () => {
  beforeEach(() => {
    vi.resetAllMocks()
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
