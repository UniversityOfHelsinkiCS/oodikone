/** NOTE: It is possible for a job to have an expired key, then a second worker
 * gets the lock and then the original job releases it giving the key to a
 * third worker on top of the second worker.
 */

const RETRY_DELAY_MS = 50
const DUMMY_VALUE = '1'

/**
 * If key doesn't already exist in redis, save it to redis with a field DUMMY_VALUE i.e. "lock"
 * If the key already exists, wait for the key to be deleted or to expire and then do as above i.e. "wait for lock" -> "lock"
 *
 * Returns a function that unlocks the lock i.e. "unlock"
 *
 * Replaces redis-lock
 */
export const createLock =
  client =>
  async (name: string, timeoutMs = 5000) => {
    const lockName = `lock.${name}`

    // "locks" if key missing, otherwise "waits for lock"
    const tryToLock = async () => await client.set(lockName, DUMMY_VALUE, { PX: timeoutMs, NX: true })
    while ((await tryToLock()) === null) {
      // "wait for lock"
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
    }

    const expiresAt = Date.now() + timeoutMs
    // function that "unlocks"
    return async () => {
      if (Date.now() < expiresAt) await client.del(lockName)
    }
  }
