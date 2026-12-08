import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUp, RotateCcw } from 'lucide-react'
import OllieCharacter from '../ollie/OllieCharacter'
import { askOllie, canRetry, errorMessage } from './askClient'
import type { ChatMessage } from './askClient'
import { buildSummary } from './summary'
import { readSummaryInput } from './readSummaryInput'
import { retryPlan, useDashboardChat } from './dashboardChat'
import { parseAnswer } from './formatAnswer'
import type { Line } from './formatAnswer'
import { usePrivateFolderStore } from '../privateFolder/privateFolderStore'
import { folderLabel } from '../privateFolder/privateFolderUtils'
import type { Bubble } from './dashboardChat'
import { QUICK_QUESTIONS } from './quickQuestions'

/** The server's limit on a question. */
const MAX_QUESTION = 500
/** Show how much room is left once a question gets this long. */
const COUNT_FROM = 400

/**
 * A read-only chat with Ollie. `frame` places the conversation and the input
 * (a sheet in the private folder, a full page on the Ollie tab).
 * - Outside the folder, the conversation is kept in memory while the app is
 *   open, so leaving the page or closing it by accident doesn't lose it.
 * - From the private folder (`includePrivate`), it lives only in this
 *   component: closing the sheet or locking the folder throws it away, so
 *   nothing about a private loan is left behind to scroll back to.
 * - `variant`: on the Ollie page, Ollie already stands above the chat, so
 *   the empty chat doesn't show a second owl, and the message box sits on
 *   the page as a card; in a sheet it's a field on the card.
 */
export default function AskOllieChat({ includePrivate, frame, variant = 'sheet' }: {
  includePrivate: boolean
  frame: (conversation: ReactNode, input: ReactNode) => ReactNode
  variant?: 'page' | 'sheet'
}) {
  const remembered = useDashboardChat()
  const [localMessages, setLocalMessages] = useState<Bubble[]>([])
  const [localWaiting, setLocalWaiting] = useState(false)
  const remember = !includePrivate
  const messages = remember ? remembered.messages : localMessages
  const waiting = remember ? remembered.waiting : localWaiting
  const add = remember ? remembered.add : (m: Bubble) => setLocalMessages((prev) => [...prev, m])
  const truncate = remember ? remembered.truncate : (count: number) => setLocalMessages((prev) => prev.slice(0, count))
  const setWaiting = remember ? remembered.setWaiting : setLocalWaiting
  const [draft, setDraft] = useState('')
  const folderName = usePrivateFolderStore((s) => s.name)
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const scrolledOnce = useRef(false)

  // Keep the newest message in view. The first time (coming back to a
  // remembered chat) jump there; after that, glide.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: scrolledOnce.current ? 'smooth' : 'auto' })
    scrolledOnce.current = true
  }, [messages, waiting])

  // The message box grows with the question, up to a few lines.
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [draft])

  /** Asks `question`, with `before` as the conversation so far. */
  const ask = async (question: string, before: Bubble[]) => {
    // Failed turns aren't real answers — keep them out of what Groq sees.
    const history: ChatMessage[] = before.filter((m) => !m.error).map(({ role, content }) => ({ role, content }))
    add({ role: 'user', content: question })
    setWaiting(true)
    const result = await askOllie({
      summary: buildSummary(readSummaryInput(includePrivate), new Date()),
      history,
      question,
    })
    // For the dashboard chat this lands even if the page was left meanwhile.
    setWaiting(false)
    add(result.ok
      ? { role: 'assistant', content: result.answer }
      : { role: 'assistant', content: errorMessage(result.error, result.retryAfter), error: true, retry: canRetry(result.error) })
  }

  const send = (text: string) => {
    const question = text.trim()
    if (!question || waiting) return
    setDraft('')
    void ask(question, messages)
  }

  const retry = retryPlan(messages)
  const tryAgain = () => {
    if (!retry || waiting) return
    truncate(retry.keep)
    void ask(retry.question, messages.slice(0, retry.keep))
  }

  const footer = (
    <form
      className={`flex items-end gap-2 rounded-[24px] border-2 border-transparent pl-4 pr-1.5 py-1.5 transition-colors focus-within:border-[var(--color-brand)] ${
        variant === 'page' ? 'bg-card' : 'bg-[var(--color-input-bg)] focus-within:bg-[var(--color-input-bg-focus)]'
      }`}
      onSubmit={(e) => {
        e.preventDefault()
        send(draft)
      }}
    >
      <label htmlFor="ask-ollie-input" className="sr-only">Ask Ollie a question</label>
      <textarea
        ref={textareaRef}
        id="ask-ollie-input"
        rows={1}
        className="chat-input flex-1 min-w-0 max-h-36 resize-none bg-transparent py-2 text-[15px] font-semibold leading-snug text-primary placeholder:text-[var(--color-text-muted)] placeholder:font-medium outline-none"
        placeholder="Ask about your money…"
        value={draft}
        maxLength={MAX_QUESTION}
        autoComplete="off"
        enterKeyHint="send"
        aria-describedby={draft.length >= COUNT_FROM ? 'ask-ollie-count' : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends; Shift+Enter starts a new line. Leave Enter alone
          // while an input method is still composing a word.
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send(draft)
          }
        }}
      />
      {draft.length >= COUNT_FROM && (
        <span id="ask-ollie-count" className="self-center text-[11px] font-semibold text-muted tabular-nums">
          {MAX_QUESTION - draft.length} left
        </span>
      )}
      <button
        type="submit"
        aria-label="Send"
        disabled={waiting || !draft.trim()}
        className="w-10 h-10 shrink-0 rounded-full bg-brand text-on-brand flex items-center justify-center disabled:opacity-35 transition-opacity active:scale-95"
      >
        <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
      </button>
    </form>
  )

  const conversation = (
    <div role="log" aria-label="Chat with Ollie" aria-live="polite" aria-busy={waiting} className="space-y-3">
      {messages.length === 0 && (
        <div className={`flex flex-col items-center text-center ${variant === 'page' ? 'pt-2' : 'pt-4'}`}>
          {variant === 'sheet' && <OllieCharacter mood="happy" />}
          <p className={`text-[16px] font-extrabold text-primary ${variant === 'sheet' ? 'mt-3' : ''}`}>What would you like to know?</p>
          <p className="text-[13px] text-muted mt-1 max-w-xs">
            {includePrivate
              ? `I can see the loans in ${folderLabel(folderName)} too, as well as your bills and savings.`
              : 'I can answer questions about your loans, bills and savings.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="min-h-10 px-4 rounded-full bg-[var(--tint-teal)] text-[13.5px] font-bold text-primary transition-transform active:scale-95"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((m, i) => (
        m.role === 'user' ? (
          <div key={i} className="flex justify-end animate-fade-in">
            <p className="max-w-[80%] rounded-[20px] rounded-br-md bg-brand text-on-brand px-4 py-2.5 text-[14.5px] font-semibold leading-snug whitespace-pre-wrap break-words">
              {m.content}
            </p>
          </div>
        ) : (
          <div key={i} className="flex items-end gap-2 animate-fade-in">
            <div className="shrink-0 self-end -mb-1">
              <OllieCharacter mood={m.error ? 'alert' : 'happy'} sizeClassName="w-10" still />
            </div>
            <div
              className="max-w-[82%] min-w-0 rounded-[20px] rounded-bl-md px-4 py-3 text-[14.5px] leading-relaxed text-primary break-words"
              style={{ backgroundColor: m.error ? 'var(--tint-red)' : 'var(--tint-neutral)' }}
            >
              {m.error ? <p>{m.content}</p> : <AnswerText text={m.content} />}
              {retry && i === messages.length - 1 && !waiting && (
                <button
                  type="button"
                  onClick={tryAgain}
                  className="mt-2.5 inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full bg-card text-[13px] font-bold text-primary transition-transform active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.5} />
                  Try again
                </button>
              )}
            </div>
          </div>
        )
      ))}

      {waiting && (
        <div className="flex items-end gap-2 animate-fade-in">
          <div className="shrink-0 self-end -mb-1">
            <OllieCharacter mood="thinking" sizeClassName="w-10" />
          </div>
          <div className="rounded-[20px] rounded-bl-md px-4 py-3.5 bg-[var(--tint-neutral)]">
            <span className="sr-only">Ollie is thinking</span>
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-pulse [animation-delay:150ms]" />
              <span className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] animate-pulse [animation-delay:300ms]" />
            </span>
          </div>
        </div>
      )}
      {/* Clear of the message box and the bottom nav when scrolled into view;
          scrolling stops at the end anyway, so a sheet isn't affected. */}
      <div ref={endRef} className="scroll-mb-[calc(11rem+env(safe-area-inset-bottom))] lg:scroll-mb-28" />
    </div>
  )

  return frame(conversation, footer)
}

/** One of Ollie's answers: bold, bullet and numbered lists, rendered as elements. */
function AnswerText({ text }: { text: string }) {
  const renderLine = (line: Line) =>
    line.map((span, i) => (span.bold ? <strong key={i} className="font-bold">{span.text}</strong> : <Fragment key={i}>{span.text}</Fragment>))

  return (
    <div className="space-y-2">
      {parseAnswer(text).map((block, i) => {
        if (block.type === 'p') {
          return (
            <p key={i}>
              {block.lines.map((line, j) => (
                <Fragment key={j}>
                  {j > 0 && <br />}
                  {renderLine(line)}
                </Fragment>
              ))}
            </p>
          )
        }
        const List = block.type === 'ul' ? 'ul' : 'ol'
        return (
          <List key={i} className={`pl-5 space-y-1 ${block.type === 'ul' ? 'list-disc' : 'list-decimal'} marker:text-[var(--color-text-muted)]`}>
            {block.items.map((item, j) => <li key={j}>{renderLine(item)}</li>)}
          </List>
        )
      })}
    </div>
  )
}
