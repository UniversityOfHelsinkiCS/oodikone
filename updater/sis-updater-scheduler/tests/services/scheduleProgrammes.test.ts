import { afterAll, afterEach, assert, beforeAll, describe, it, vi } from 'vitest'

import { knexConnection } from '../../src/db/connection'
import { scheduleProgrammes } from '../../src/scheduler'
import { logger } from '../../src/utils/logger'
import { redisClient } from '../../src/utils/redis'

const addToQueue = vi.hoisted(() => vi.fn())

vi.mock('../../src/queue', () => ({
  queue: { add: addToQueue },
  queueEvents: { on: vi.fn() },
}))

const addedToQueue = () => addToQueue.mock.calls.flatMap(([, ids]) => ids as string[])

describe('scheduleProgrammes', () => {
  beforeAll(async () => {
    logger.silent = true
    await knexConnection.connect()
  })

  it('should add programme ids to queue', async () => {
    await scheduleProgrammes()

    assert.isOk(addedToQueue().length > 0)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    await Promise.all([knexConnection.knex.destroy(), redisClient.close()])
  })
})
