const RETRY_DELAY_MS = 50

/** Replaces redis-lock */
export const createLock =
  client =>
  async (name, timeoutMs = 5000) => {
    const lockName = `lock.${name}`
    while ((await client.set(lockName, '1', { PX: timeoutMs, NX: true })) === null) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
    }
    const expiresAt = Date.now() + timeoutMs
    return async () => {
      if (Date.now() < expiresAt) await client.del(lockName)
    }
  }
