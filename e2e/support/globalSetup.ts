import { createClient } from 'redis'

const REDIS_URL = 'redis://localhost:6379'

// Cached statistics depend on the date they were calculated on, which may differ from the mocked test time
const flushRedis = async () => {
  const redisClient = createClient({ url: REDIS_URL, socket: { reconnectStrategy: false } })

  await redisClient.connect()
  await redisClient.flushAll()
  await redisClient.close()
}

// oxlint-disable-next-line no-default-export
export default async () => {
  try {
    await flushRedis()
  } catch (error) {
    throw new Error(`Could not flush Redis at ${REDIS_URL}. Start the CI containers with \`npm run oodikone:ci\`.`, {
      cause: error,
    })
  }
}
