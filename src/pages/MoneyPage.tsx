import { useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Minus, Plus, Trash2, Wallet } from 'lucide-react'
import { useCashStore } from '../features/cash/cashStore'
import { cashTotals, sortEntries } from '../features/cash/cashUtils'
import CashEntryForm from '../features/cash/CashEntryForm'
import type { CashEntry, CashEntryType } from '../features/cash/cashTypes'
import CurrencyAmount from '../components/CurrencyAmount'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import { showToast } from '../components/toastEvents'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import { LOCALE } from '../core/locale'
import { parseLocalISODate } from '../core/time/localDate'

function shortDate(iso: string): string {
  return parseLocalISODate(iso).toLocaleDateString(LOCALE, { weekday: 'short', month: 'short', day: 'numeric' })
}

/** A peso amount with an explicit sign, so money out never reads as money in. */
function Signed({ value, sign }: { value: number; sign: '+' | '−' }) {
  return <>{sign}<CurrencyAmount value={value} /></>
}

function EntryRow({ entry, onDelete }: { entry: CashEntry; onDelete: () => void }) {
  const income = entry.type === 'income'
  const Icon = income ? ArrowDownLeft : ArrowUpRight
  const title = entry.note || (income ? 'Income' : 'Expense')
  return (
    <li className="flex items-center gap-3 py-3">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${income ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/10 text-red-500 dark:text-red-400'}`}>
        <Icon className="w-[18px] h-[18px]" strokeWidth={2.25} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-primary truncate">{title}</p>
        <p className="text-[11px] text-muted">{shortDate(entry.date)}</p>
      </div>
      <span className={`text-[14px] font-bold tabular-nums ${income ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary'}`}>
        <Signed value={entry.amount} sign={income ? '+' : '−'} />
      </span>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${title}`}
        className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-muted hover:text-red-500 hover:bg-subtle transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </li>
  )
}

function ConfirmClear({ count, onCancel, onConfirm }: { count: number; onCancel: () => void; onConfirm: () => void }) {
  useBodyScrollLock(true)
  return (
    <div className="fixed inset-0 bg-overlay z-50 flex items-center justify-center p-5 animate-fade-in">
      <div role="alertdialog" aria-labelledby="clear-money-title" aria-describedby="clear-money-body" className="bg-card rounded-2xl p-6 max-w-[320px] w-full border border-themed transition-colors animate-scale-in">
        <h3 id="clear-money-title" className="font-bold text-primary text-[18px] tracking-tight mb-2">Clear all entries?</h3>
        <p id="clear-money-body" className="text-[13px] text-secondary mb-6">
          This removes {count === 1 ? 'your 1 entry' : `all ${count} entries`} so you can start fresh. Your loans, bills and savings aren’t touched. You can undo right after.
        </p>
        <div className="flex gap-2.5">
          <button onClick={onCancel} className="flex-1 py-3 rounded-xl bg-subtle text-secondary font-semibold text-[14px] hover:opacity-80 transition-opacity">
            Cancel
          </button>
          <button onClick={onConfirm} className="flex-1 py-3 rounded-xl font-bold text-[14px] bg-red-500 text-white hover:opacity-90 transition-opacity">
            Clear all
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MoneyPage() {
  const { entries, addEntry, deleteEntry, clearAll } = useCashStore()
  const [adding, setAdding] = useState<CashEntryType | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const totals = useMemo(() => cashTotals(entries), [entries])
  const sorted = useMemo(() => sortEntries(entries), [entries])
  const negative = totals.balance < 0

  function handleDelete(entry: CashEntry) {
    const undo = deleteEntry(entry.id)
    showToast(`${entry.type === 'income' ? 'Income' : 'Expense'} deleted`, { label: 'UNDO', onClick: undo })
  }

  function handleClear() {
    const undo = clearAll()
    setConfirmClear(false)
    showToast('All entries cleared', { label: 'UNDO', onClick: undo })
  }

  return (
    <div className="min-h-screen bg-page transition-colors duration-300">
      <PageHeader title="Money" subtitle="What came in, what went out">
        <div className="rounded-2xl p-4 bg-card border border-themed">
          <span className="text-[11px] font-semibold text-muted">Money on hand</span>
          <p className={`text-[32px] font-extrabold font-display tabular-nums tracking-tight mt-1 ${negative ? 'text-red-500 dark:text-red-400' : 'text-primary'}`}>
            {negative ? <Signed value={-totals.balance} sign="−" /> : <CurrencyAmount value={totals.balance} />}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-divider">
            <div>
              <span className="text-[11px] font-semibold text-muted">Income</span>
              <p className="text-[15px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400"><CurrencyAmount value={totals.income} /></p>
            </div>
            <div>
              <span className="text-[11px] font-semibold text-muted">Expenses</span>
              <p className="text-[15px] font-bold tabular-nums text-primary"><CurrencyAmount value={totals.expenses} /></p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setAdding('income')}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-emerald-600 text-white font-bold text-[14px] hover:opacity-90 active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" /> Income
          </button>
          <button
            type="button"
            onClick={() => setAdding('expense')}
            className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-red-500 text-white font-bold text-[14px] hover:opacity-90 active:scale-[0.98] transition-all"
          >
            <Minus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" /> Expense
          </button>
        </div>
      </PageHeader>

      <div className="max-w-2xl mx-auto px-3 pt-3 pb-28">
        {sorted.length === 0 ? (
          <EmptyState icon={Wallet} mood="happy" title="No entries yet" subtitle="Add the money you have now as income, then log what you spend." />
        ) : (
          <>
            <div className="bg-card rounded-2xl border border-themed px-4">
              <ul className="divide-y divide-[var(--color-divider)]" aria-label="Entries">
                {sorted.map((entry) => <EntryRow key={entry.id} entry={entry} onDelete={() => handleDelete(entry)} />)}
              </ul>
            </div>
            <div className="flex justify-center mt-4">
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-[13px] font-semibold text-red-500 dark:text-red-400 px-4 py-2 rounded-full hover:bg-subtle transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Clear all and start over
              </button>
            </div>
          </>
        )}
      </div>

      {adding && (
        <CashEntryForm
          initialType={adding}
          onSubmit={(data) => {
            addEntry(data)
            setAdding(null)
          }}
          onClose={() => setAdding(null)}
        />
      )}
      {confirmClear && <ConfirmClear count={entries.length} onCancel={() => setConfirmClear(false)} onConfirm={handleClear} />}
    </div>
  )
}
