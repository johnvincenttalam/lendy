import { useState } from 'react'
import Sheet from '../../components/Sheet'
import { localISODate } from '../../core/time/localDate'
import type { CashEntryFormData, CashEntryType } from './cashTypes'

type Props = {
  initialType?: CashEntryType
  onSubmit: (data: CashEntryFormData) => void
  onClose: () => void
}

const TYPES: { type: CashEntryType; label: string }[] = [
  { type: 'expense', label: 'Expense' },
  { type: 'income', label: 'Income' },
]

/** Money that came in or went out: type, amount, what for, and when. */
export default function CashEntryForm({ initialType = 'expense', onSubmit, onClose }: Props) {
  const [type, setType] = useState<CashEntryType>(initialType)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(() => localISODate(new Date()))
  const [error, setError] = useState('')
  const isIncome = type === 'income'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!amount || !Number.isFinite(value) || value <= 0) {
      setError('Enter an amount above zero')
      return
    }
    onSubmit({ type, amount: value, note: note.trim() || undefined, date: date || localISODate(new Date()) })
  }

  const footer = (
    <button
      type="submit"
      form="cash-entry-form"
      className={`w-full font-bold py-3.5 rounded-2xl active:scale-[0.98] transition-all text-[15px] tracking-tight hover:opacity-90 text-white ${isIncome ? 'bg-emerald-600' : 'bg-red-500'}`}
    >
      {isIncome ? 'Add income' : 'Add expense'}
    </button>
  )

  return (
    <Sheet title={isIncome ? 'Money in' : 'Money out'} onClose={onClose} footer={footer}>
      <form id="cash-entry-form" onSubmit={handleSubmit} className="space-y-4">
        <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-subtle">
          {TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              role="radio"
              aria-checked={type === t.type}
              onClick={() => setType(t.type)}
              className={`py-2 rounded-lg text-[14px] font-semibold transition-all ${
                type === t.type ? 'bg-card text-primary shadow-sm' : 'text-muted hover:opacity-80'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="cash-amount" className="block text-[12px] font-semibold text-muted mb-1.5">Amount (₱)</label>
          <div className={error ? 'rounded-[14px] ring-2 ring-red-500/50' : undefined}>
            <input
              id="cash-amount"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError('') }}
              inputMode="decimal"
              placeholder="1,000"
              aria-invalid={!!error}
              aria-describedby={error ? 'cash-amount-error' : undefined}
              className="input-field"
              autoFocus
            />
          </div>
          {error && <p id="cash-amount-error" className="text-[11px] text-red-500 dark:text-red-400 mt-1 font-medium">{error}</p>}
        </div>

        <div>
          <label htmlFor="cash-note" className="block text-[12px] font-semibold text-muted mb-1.5">
            {isIncome ? 'From' : 'What for'}
          </label>
          <input
            id="cash-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isIncome ? 'Salary, 13th month… (optional)' : 'Groceries, gifts… (optional)'}
            maxLength={100}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="cash-date" className="block text-[12px] font-semibold text-muted mb-1.5">Date</label>
          <input id="cash-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
        </div>
      </form>
    </Sheet>
  )
}
