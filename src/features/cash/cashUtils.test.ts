import { describe, it, expect } from 'vitest'
import { cashTotals, sortEntries } from './cashUtils'
import type { CashEntry } from './cashTypes'

// Synthetic records only — never real data.
const entry = (id: string, over: Partial<CashEntry> = {}): CashEntry => ({
  id, type: 'expense', amount: 100, date: '2026-12-01', createdAt: '2026-12-01T08:00:00.000Z', ...over,
})

describe('cashTotals', () => {
  it('is all zero with no entries', () => {
    expect(cashTotals([])).toEqual({ income: 0, expenses: 0, balance: 0 })
  })

  it('adds income, subtracts expenses, and rounds to centavos', () => {
    const totals = cashTotals([
      entry('a', { type: 'income', amount: 10000.1 }),
      entry('b', { type: 'income', amount: 0.2 }),
      entry('c', { type: 'expense', amount: 2500.15 }),
      entry('d', { type: 'expense', amount: 0.1 }),
    ])
    expect(totals).toEqual({ income: 10000.3, expenses: 2500.25, balance: 7500.05 })
  })

  it('can go below zero when spending passes income', () => {
    expect(cashTotals([entry('a', { type: 'income', amount: 500 }), entry('b', { amount: 800 })]).balance).toBe(-300)
  })
})

describe('sortEntries', () => {
  it('puts the newest date first, and the latest added first within a day', () => {
    const list = [
      entry('old', { date: '2026-11-30' }),
      entry('early', { date: '2026-12-02', createdAt: '2026-12-02T08:00:00.000Z' }),
      entry('late', { date: '2026-12-02', createdAt: '2026-12-02T20:00:00.000Z' }),
    ]
    expect(sortEntries(list).map((e) => e.id)).toEqual(['late', 'early', 'old'])
  })

  it('leaves the list it was given alone', () => {
    const list = [entry('a', { date: '2026-11-01' }), entry('b', { date: '2026-12-01' })]
    sortEntries(list)
    expect(list.map((e) => e.id)).toEqual(['a', 'b'])
  })
})
