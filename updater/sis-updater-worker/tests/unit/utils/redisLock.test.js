import { describe, expect, it, vi } from 'vitest'

import { createLock } from '@/utils/redisLock.js'

const createFakeClient = () => {
  const store = new Set()
  return {
    set: vi.fn(async (key, _value, { NX }) => {
      if (NX && store.has(key)) return null
      store.add(key)
      return 'OK'
    }),
    del: vi.fn(async key => store.delete(key)),
  }
}

describe('createLock', () => {
  it('sets the lock key with expiry and only-if-absent options', async () => {
    const client = createFakeClient()
    await createLock(client)('migrations', 1000)
    expect(client.set).toHaveBeenCalledWith('lock.migrations', '1', { PX: 1000, NX: true })
  })

  it('waits until the current holder unlocks', async () => {
    const lock = createLock(createFakeClient())
    const unlockFirst = await lock('purge')
    let secondAcquired = false
    const second = lock('purge').then(unlock => {
      secondAcquired = true
      return unlock
    })

    await new Promise(resolve => setTimeout(resolve, 120))
    expect(secondAcquired).toBe(false)

    await unlockFirst()
    await second
    expect(secondAcquired).toBe(true)
  })

  it('does not delete the key after the lock has expired', async () => {
    vi.useFakeTimers()
    const client = createFakeClient()
    const unlock = await createLock(client)('purge', 1000)
    vi.advanceTimersByTime(1001)
    await unlock()
    expect(client.del).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})
