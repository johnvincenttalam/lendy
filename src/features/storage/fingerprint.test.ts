import { describe, it, expect } from 'vitest'
import { fingerprintLegacy } from './fingerprint'
import { memoryStorage } from './testStorage'
import { STORAGE_FIELDS } from '../backup/schema'

// Synthetic records only — never real data.
describe('fingerprintLegacy', () => {
  it('changes when an old data key changes', () => {
    const s = memoryStorage({ [STORAGE_FIELDS.loans]: '[]' })
    const before = fingerprintLegacy(s)
    s.setItem(STORAGE_FIELDS.loans, '[{"id":"L1"}]')
    expect(fingerprintLegacy(s)).not.toBe(before)
  })

  it('is the same as before money entries existed, so a moved phone is not told its old copy changed', () => {
    // Fingerprint of the seven original keys, all missing, as saved by 1.15/1.16.
    expect(fingerprintLegacy(memoryStorage())).toBe('93f7bd74')
    const s = memoryStorage()
    s.setItem(STORAGE_FIELDS.cashEntries, '[{"id":"C1"}]')
    expect(fingerprintLegacy(s)).toBe('93f7bd74')
  })
})
