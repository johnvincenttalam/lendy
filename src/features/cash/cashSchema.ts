import { z } from 'zod'
import type { CashEntry } from './cashTypes'
import { dateString, optionalText } from '../../core/validation/fields'

/** A money entry as read from a backup or the old storage; see loanSchema for the rules. */
export const cashEntrySchema = z.looseObject({
  id: z.string().min(1),
  type: z.enum(['income', 'expense']),
  amount: z.number().nonnegative(),
  note: optionalText,
  date: dateString,
  createdAt: dateString,
}).transform((e) => e as CashEntry)
