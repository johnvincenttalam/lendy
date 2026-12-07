import { create } from 'zustand'
import type { CashEntry, CashEntryFormData } from './cashTypes'
import { roundToCentavo } from './cashUtils'
import { persist } from '../storage/persist'

type CashStore = {
  entries: CashEntry[]
  addEntry: (data: CashEntryFormData) => void
  /** Removes one entry. Returns an undo that puts it back where it was (once). */
  deleteEntry: (id: string) => () => void
  /** Removes every entry. Returns an undo that puts them back (once), keeping anything added since. */
  clearAll: () => () => void
  /** Fills the store from storage: at start-up, and after a restore or undo. */
  hydrate: (entries: CashEntry[]) => void
}

export const useCashStore = create<CashStore>((set, get) => {
  function save(entries: CashEntry[]) {
    void persist({ cashEntries: { next: entries, prev: get().entries } })
    set({ entries })
  }

  return {
    entries: [],

    addEntry: (data) => {
      const note = data.note?.trim()
      const entry: CashEntry = {
        id: crypto.randomUUID(),
        type: data.type,
        amount: roundToCentavo(data.amount),
        ...(note ? { note } : {}),
        date: data.date,
        createdAt: new Date().toISOString(),
      }
      save([...get().entries, entry])
    },

    deleteEntry: (id) => {
      const before = get().entries
      const index = before.findIndex((e) => e.id === id)
      if (index < 0) return () => {}
      const removed = before[index]
      save(before.filter((e) => e.id !== id))
      let used = false
      return () => {
        if (used) return
        used = true
        const now = get().entries
        if (now.some((e) => e.id === id)) return
        save([...now.slice(0, index), removed, ...now.slice(index)])
      }
    },

    clearAll: () => {
      const removed = get().entries
      save([])
      let used = false
      return () => {
        if (used) return
        used = true
        const ids = new Set(get().entries.map((e) => e.id))
        save([...removed.filter((e) => !ids.has(e.id)), ...get().entries])
      }
    },

    hydrate: (entries) => set({ entries }),
  }
})
