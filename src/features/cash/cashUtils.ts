import type { CashEntry, CashTotals } from './cashTypes'

/** Pesos rounded to the centavo. */
export const roundToCentavo = (x: number): number => Math.round(x * 100) / 100

/** Money in, money out, and what's left (may be below zero). Summed in centavos so it never drifts. */
export function cashTotals(entries: CashEntry[]): CashTotals {
  let income = 0
  let expenses = 0
  for (const e of entries) {
    const c = Math.round(e.amount * 100)
    if (e.type === 'income') income += c
    else expenses += c
  }
  return { income: income / 100, expenses: expenses / 100, balance: (income - expenses) / 100 }
}

/** Newest day first; within a day, the one added last first. Returns a new list. */
export function sortEntries(entries: CashEntry[]): CashEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
}
