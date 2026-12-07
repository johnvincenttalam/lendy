/** Money that came in or went out; together they give what's on hand now. */
export type CashEntryType = 'income' | 'expense'

export type CashEntry = {
  id: string
  type: CashEntryType
  /** Pesos, always positive; `type` says which way it went. */
  amount: number
  note?: string
  /** The day it happened, YYYY-MM-DD (local). */
  date: string
  createdAt: string
}

export type CashEntryFormData = {
  type: CashEntryType
  amount: number
  note?: string
  date: string
}

export type CashTotals = { income: number; expenses: number; balance: number }
