import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { initializeDatabaseConnection } from '@/database/connection'
import { setCreditStats } from '@/services/analyticsService'
import { getCreditsProduced } from '@/services/providerCredits'
import { redisClient } from '@/services/redis'

const PROGRAMME_CODE = 'KH99_999'
const REDIS_KEY = `CREDIT_STATS_${PROGRAMME_CODE}_CALENDAR_YEAR_SPECIAL_INCLUDED`

describe('getCreditsProduced', () => {
  beforeAll(async () => {
    await initializeDatabaseConnection()
  })

  afterAll(async () => {
    await redisClient.del(REDIS_KEY)
  })

  it('returns cached stats instead of recomputing them', async () => {
    const cachedStats = { id: PROGRAMME_CODE, stats: { 2020: { basic: 123 } } }
    await setCreditStats(cachedStats, false, true)

    expect(await getCreditsProduced(PROGRAMME_CODE, false)).toEqual(cachedStats)
  })
})
