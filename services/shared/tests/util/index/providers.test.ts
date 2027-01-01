import {
  handleDoctoralProgrammeCode,
  handleOldDoctoralProgrammeCode,
  handleUnderscoreProgrammeCode,
  programmeCodeToProviderCode,
} from '../../../util'
import { describe, it, assert } from 'vitest'

describe('handleDoctoralProgrammeCode', () => {
  it('should replace DP from programme code', () => {
    assert.strictEqual(handleDoctoralProgrammeCode('DP010'), 'DS010')
  })

  it.each(['KH50_005', 'T920101'])('should not replace anything else in %s', code => {
    assert.notInclude(handleDoctoralProgrammeCode(code), 'DS')
  })
})

describe('handleOldDoctoralProgrammeCode', () => {
  it('should change T-prefix to 7', () => {
    assert.strictEqual(handleOldDoctoralProgrammeCode('T920101'), '7920101')
  })

  it('should increment the code for specific code-ranges', () => {
    assert.strictEqual(handleOldDoctoralProgrammeCode('T920110'), '7920111')
  })
})

describe('handleUnderscoreProgrammeCode', () => {
  it('should transform the code correctly', () => {
    assert.strictEqual(handleUnderscoreProgrammeCode('KH50_005'), '500-K005')
  })
})

describe('programmeCodeToProviderCode', () => {
  it('should correctly use underscored fn', () => {
    assert.strictEqual(programmeCodeToProviderCode('KH50_005'), '500-K005')
  })
})
