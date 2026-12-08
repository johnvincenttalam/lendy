import { describe, it, expect, beforeEach } from 'vitest'
import { retryPlan, useDashboardChat } from './dashboardChat'
import type { Bubble } from './dashboardChat'

describe('useDashboardChat', () => {
  beforeEach(() => useDashboardChat.getState().clear())

  it('keeps the conversation after the sheet closes', () => {
    useDashboardChat.getState().add({ role: 'user', content: 'Biggest loan?' })
    useDashboardChat.getState().add({ role: 'assistant', content: 'Phone.' })
    // A newly opened sheet reads the same store.
    expect(useDashboardChat.getState().messages.map((m) => m.content)).toEqual(['Biggest loan?', 'Phone.'])
  })

  it('remembers that Ollie is still thinking', () => {
    useDashboardChat.getState().setWaiting(true)
    expect(useDashboardChat.getState().waiting).toBe(true)
  })

  it('starts a new chat', () => {
    useDashboardChat.getState().add({ role: 'user', content: 'hi' })
    useDashboardChat.getState().setWaiting(true)
    useDashboardChat.getState().clear()
    expect(useDashboardChat.getState().messages).toEqual([])
    expect(useDashboardChat.getState().waiting).toBe(false)
  })
})

describe('useDashboardChat.truncate', () => {
  beforeEach(() => useDashboardChat.getState().clear())

  it('drops the messages after the given count', () => {
    for (const content of ['a', 'b', 'c']) useDashboardChat.getState().add({ role: 'user', content })
    useDashboardChat.getState().truncate(1)
    expect(useDashboardChat.getState().messages.map((m) => m.content)).toEqual(['a'])
  })
})

describe('retryPlan', () => {
  const q = (content: string): Bubble => ({ role: 'user', content })
  const a = (content: string): Bubble => ({ role: 'assistant', content })
  const failed = (retry: boolean): Bubble => ({ role: 'assistant', content: 'oops', error: true, retry })

  it('re-asks the question before a failed answer, dropping both bubbles', () => {
    expect(retryPlan([q('hi'), a('Hello!'), q('Biggest loan?'), failed(true)]))
      .toEqual({ keep: 2, question: 'Biggest loan?' })
  })

  it('offers nothing when the last answer worked', () => {
    expect(retryPlan([q('hi'), a('Hello!')])).toBeNull()
    expect(retryPlan([])).toBeNull()
  })

  it("offers nothing when trying again can't help (not set up, wrong copy of the app)", () => {
    expect(retryPlan([q('hi'), failed(false)])).toBeNull()
  })
})
