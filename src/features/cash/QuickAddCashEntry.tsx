import CashEntryForm from './CashEntryForm'
import { useCashStore } from './cashStore'
import { showToast } from '../../components/toastEvents'

export default function QuickAddCashEntry({ onClose }: { onClose: () => void }) {
  const addEntry = useCashStore((s) => s.addEntry)
  return (
    <CashEntryForm
      onSubmit={(data) => {
        addEntry(data)
        showToast(data.type === 'income' ? 'Income added' : 'Expense added')
        onClose()
      }}
      onClose={onClose}
    />
  )
}
