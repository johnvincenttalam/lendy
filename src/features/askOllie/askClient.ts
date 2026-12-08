/**
 * Browser side of Ask Ollie: posts the summary and question to the app's
 * own /api/ask function, which holds the Groq key (see api/ask.ts).
 */

/** Same site as the app; on GitHub Pages this path doesn't exist (→ 'unavailable'). */
export const ASK_URL = `${import.meta.env.BASE_URL}api/ask`
/** Earlier turns sent with each question, so requests stay small. */
export const MAX_HISTORY = 10
/** The server rejects longer turns; long earlier answers are shortened to fit. */
export const MAX_TURN = 2_000

export type ChatMessage = { role: 'user' | 'assistant'; content: string }
export type AskError = 'not-configured' | 'unavailable' | 'rate-limit' | 'offline' | 'failed'
export type AskResult =
  | { ok: true; answer: string }
  | { ok: false; error: AskError; retryAfter?: number }

export async function askOllie(opts: {
  summary: string
  history: ChatMessage[]
  question: string
  fetchImpl?: typeof fetch
  url?: string
}): Promise<AskResult> {
  let res: Response
  try {
    res = await (opts.fetchImpl ?? fetch)(opts.url ?? ASK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        summary: opts.summary,
        history: opts.history.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_TURN) })),
        question: opts.question,
      }),
    })
  } catch {
    return { ok: false, error: 'offline' }
  }

  // No function here (e.g. the GitHub Pages copy: 404, or 405 for a POST).
  if (res.status === 404 || res.status === 405) return { ok: false, error: 'unavailable' }

  let data: { answer?: unknown; error?: unknown; retryAfter?: unknown }
  try {
    data = await res.json()
  } catch {
    return { ok: false, error: 'failed' }
  }

  if (res.ok && typeof data.answer === 'string' && data.answer.trim()) {
    return { ok: true, answer: data.answer.trim() }
  }
  if (data.error === 'not-configured') return { ok: false, error: 'not-configured' }
  if (data.error === 'rate-limit') {
    const seconds = Number(data.retryAfter)
    return Number.isFinite(seconds) && seconds > 0
      ? { ok: false, error: 'rate-limit', retryAfter: seconds }
      : { ok: false, error: 'rate-limit' }
  }
  return { ok: false, error: 'failed' }
}

/** Whether asking the same question again could work (not for a missing key or the wrong copy of the app). */
export function canRetry(error: AskError): boolean {
  return error === 'offline' || error === 'failed' || error === 'rate-limit'
}

export function errorMessage(error: AskError, retryAfter?: number): string {
  switch (error) {
    case 'not-configured':
      return "Ask Ollie isn't set up yet."
    case 'unavailable':
      return 'Ask Ollie only works on the Vercel version of the app.'
    case 'rate-limit':
      return retryAfter && retryAfter > 90
        ? `Ollie has answered a lot of questions for now. Try again in about ${Math.ceil(retryAfter / 60)} minutes.`
        : "Ollie has answered a lot of questions for now. Try again in a minute."
    case 'offline':
      return 'No connection. Ollie needs the internet to answer.'
    default:
      return "Ollie couldn't get an answer. Try again."
  }
}
