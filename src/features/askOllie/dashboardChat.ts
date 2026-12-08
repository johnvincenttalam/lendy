import { create } from 'zustand'
import type { ChatMessage } from './askClient'

/**
 * A chat bubble; `error` marks Ollie's failure notes, which aren't sent back
 * to Groq, and `retry` that asking again could work.
 */
export type Bubble = ChatMessage & { error?: boolean; retry?: boolean }

type DashboardChat = {
  messages: Bubble[]
  waiting: boolean
  add: (message: Bubble) => void
  setWaiting: (waiting: boolean) => void
  /** Keeps only the first `count` messages (Try again drops the failed turn). */
  truncate: (count: number) => void
  clear: () => void
}

/**
 * The dashboard chat's conversation, kept in memory only: closing the sheet
 * by accident doesn't lose it, but nothing is written to storage, so
 * reloading the app starts fresh. The folder chat never uses this — it
 * sees private loans, so it clears whenever it closes.
 */
export const useDashboardChat = create<DashboardChat>((set) => ({
  messages: [],
  waiting: false,
  add: (message) => set((s) => ({ messages: [...s.messages, message] })),
  setWaiting: (waiting) => set({ waiting }),
  truncate: (count) => set((s) => ({ messages: s.messages.slice(0, count) })),
  clear: () => set({ messages: [], waiting: false }),
}))

/**
 * Try again: when the last bubble is a failure that asking again could fix,
 * the question to re-ask and how many messages to keep (both the question
 * and the failure go, so the question isn't shown twice).
 */
export function retryPlan(messages: Bubble[]): { keep: number; question: string } | null {
  const last = messages[messages.length - 1]
  const asked = messages[messages.length - 2]
  if (!last?.error || !last.retry || asked?.role !== 'user') return null
  return { keep: messages.length - 2, question: asked.content }
}
