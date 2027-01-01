import { assert, describe, it, vi } from 'vitest'

import { getCodePeriod } from '@/services/providers'

vi.mock('@/models', () => ({}))

const version = (code: string, validFrom: string) => ({ code, valid_from: new Date(validFrom) })

describe('getCodePeriod', () => {
  it('should not limit a code that has never changed', () => {
    const versions = [version('KH50_005', '2020-08-01'), version('KH50_005', '2023-08-01')]
    assert.deepEqual(getCodePeriod('KH50_005', versions), { from: null, to: null })
  })

  it('should split the codes at the first version of the new code regardless of version order', () => {
    const versions = [
      version('KH50_006', '2026-08-01'),
      version('KH50_005', '2020-08-01'),
      version('KH50_006', '2023-08-01'),
      version('KH50_005', '2017-08-01'),
    ]
    const changeDate = new Date('2023-08-01')

    assert.deepEqual(getCodePeriod('KH50_005', versions), { from: null, to: changeDate })
    assert.deepEqual(getCodePeriod('KH50_006', versions), { from: changeDate, to: null })
  })

  it('should limit a code from both ends if it is between two other codes', () => {
    const versions = [
      version('KH50_005', '2017-08-01'),
      version('KH50_006', '2020-08-01'),
      version('KH50_007', '2023-08-01'),
    ]
    assert.deepEqual(getCodePeriod('KH50_006', versions), {
      from: new Date('2020-08-01'),
      to: new Date('2023-08-01'),
    })
  })

  it('should treat a version without a start date as the oldest', () => {
    const versions = [version('KH50_006', '2023-08-01'), { code: 'KH50_005', valid_from: null }]
    assert.deepEqual(getCodePeriod('KH50_005', versions), { from: null, to: new Date('2023-08-01') })
  })

  it('should not limit a code without versions', () => {
    assert.deepEqual(getCodePeriod('H50', []), { from: null, to: null })
  })
})
