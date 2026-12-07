import { Wallet } from 'lucide-react'
import type { ModuleDef } from '../../core/modules/types'
import QuickAddCashEntry from './QuickAddCashEntry'

export const cashModule: ModuleDef = {
  id: 'cash',
  nav: [{ path: '/money', label: 'Money', description: 'Track your income, expenses and money on hand', icon: Wallet, group: 'money' }],
  quickAdd: [{ id: 'cash-entry', label: 'Income or expense', icon: Wallet, Form: QuickAddCashEntry }],
  contextAdd: [{ path: '/money', actionId: 'cash-entry' }],
}
