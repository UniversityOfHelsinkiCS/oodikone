import { programmeCodeToProviderCode } from '../../../util'
import { describe, it, assert } from 'vitest'

describe('programmeCodeToProviderCode', () => {
  it('should correctly call underscored handler for underscored codes', () => {
    assert.strictEqual(programmeCodeToProviderCode('KH50_005'), '500-K005')
  })

  it('should correctly call doctoral handler for codes with DP prefix', () => {
    assert.strictEqual(programmeCodeToProviderCode('DP010'), 'DS010')
  })

  it('should correctly call old doctoral handler for codes with T prefix', () => {
    assert.strictEqual(programmeCodeToProviderCode('T920101'), '7920101')
  })

  it('should skip code without underscore or DP/T prefix', () => {
    assert.strictEqual(programmeCodeToProviderCode('CODE'), 'CODE')
  })
})
