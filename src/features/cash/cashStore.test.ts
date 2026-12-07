import { describe, it, expect, beforeEach } from 'vitest'
import { useCashStore } from './cashStore'
import { setActiveStorage } from '../storage/activeStorage'
import { createLocalStorageBackend } from '../storage/localStorageBackend'
import { localSafetyStore } from '../storage/safetyCopyStore'
import { whenSaved } from '../storage/persist'
import { memoryStorage } from '../storage/testStorage'
import type { MemoryStorage } from '../storage/testStorage'
import { STORAGE_FIELDS } from '../backup/schema'

// Synthetic records only — never real data.
let storage: MemoryStorage

beforeEach(() => {
  storage = memoryStorage()
  setActiveStorage({ backend: createLocalStorageBackend(storage), safety: localSafetyStore(storage), prefs: storage, db: null })
  useCashStore.getState().hydrate([])
})

const saved = () => JSON.parse(storage.map.get(STORAGE_FIELDS.cashEntries) ?? '[]') as { id: string; amount: number }[]

describe('the money store', () => {
  it('adds an entry, rounded to centavos, and saves it', async () => {
    useCashStore.getState().addEntry({ type: 'income', amount: 1500.555, date: '2026-12-05', note: ' Salary ' })
    await whenSaved()
    const [e] = useCashStore.getState().entries
    expect(e).toMatchObject({ type: 'income', amount: 1500.56, date: '2026-12-05', note: 'Salary' })
    expect(typeof e.id).toBe('string')
    expect(saved()).toHaveLength(1)
  })

  it('deletes one entry', async () => {
    const { addEntry } = useCashStore.getState()
    addEntry({ type: 'income', amount: 100, date: '2026-12-01' })
    addEntry({ type: 'expense', amount: 40, date: '2026-12-02' })
    const first = useCashStore.getState().entries[0]
    useCashStore.getState().deleteEntry(first.id)
    await whenSaved()
    expect(useCashStore.getState().entries.map((e) => e.amount)).toEqual([40])
    expect(saved().map((e) => e.amount)).toEqual([40])
  })

  it('undoing a delete puts the entry back in its place', async () => {
    const { addEntry } = useCashStore.getState()
    addEntry({ type: 'income', amount: 100, date: '2026-12-01' })
    addEntry({ type: 'expense', amount: 40, date: '2026-12-02' })
    addEntry({ type: 'expense', amount: 5, date: '2026-12-03' })
    const undo = useCashStore.getState().deleteEntry(useCashStore.getState().entries[1].id)
    undo()
    undo()
    await whenSaved()
    expect(useCashStore.getState().entries.map((e) => e.amount)).toEqual([100, 40, 5])
    expect(saved().map((e) => e.amount)).toEqual([100, 40, 5])
  })

  it('clears everything, and undo brings it back alongside anything added since', async () => {
    const { addEntry } = useCashStore.getState()
    addEntry({ type: 'income', amount: 100, date: '2026-12-01' })
    addEntry({ type: 'expense', amount: 40, date: '2026-12-02' })
    const undo = useCashStore.getState().clearAll()
    await whenSaved()
    expect(useCashStore.getState().entries).toEqual([])
    expect(saved()).toEqual([])

    useCashStore.getState().addEntry({ type: 'income', amount: 7, date: '2026-12-03' })
    undo()
    await whenSaved()
    expect(useCashStore.getState().entries.map((e) => e.amount)).toEqual([100, 40, 7])
    expect(saved().map((e) => e.amount)).toEqual([100, 40, 7])
  })

  it('undoing a clear twice does not add the entries twice', async () => {
    useCashStore.getState().addEntry({ type: 'income', amount: 100, date: '2026-12-01' })
    const undo = useCashStore.getState().clearAll()
    undo()
    undo()
    await whenSaved()
    expect(useCashStore.getState().entries).toHaveLength(1)
  })
})
