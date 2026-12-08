import { RotateCcw } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import OllieCompanion from '../features/ollie/OllieCompanion'
import AskOllieChat from '../features/askOllie/AskOllieChat'
import { useDashboardChat } from '../features/askOllie/dashboardChat'

/**
 * Ollie's own tab: what Ollie wants you to know right now, then the chat.
 * Private-folder loans never appear here; the folder has its own chat.
 * The message box always sits at the bottom of the screen, above the
 * bottom nav on phones.
 */
export default function OlliePage() {
  const hasChat = useDashboardChat((s) => s.messages.length > 0)
  const waiting = useDashboardChat((s) => s.waiting)
  const clear = useDashboardChat((s) => s.clear)

  return (
    <div className="min-h-[100dvh] flex flex-col bg-page transition-colors duration-300">
      {/* A block wrapper, so the header keeps its full width in the column. */}
      <div>
        <PageHeader
          title="Ollie"
          subtitle="Your money buddy"
          action={hasChat && (
            <button
              type="button"
              onClick={clear}
              disabled={waiting}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-card border border-themed text-[13px] font-bold text-primary disabled:opacity-40 transition-opacity"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
              New chat
            </button>
          )}
        />
      </div>
      <div className="flex-1 flex flex-col w-full max-w-2xl mx-auto px-4 pt-4">
        <OllieCompanion className="mb-5" />
        <AskOllieChat
          includePrivate={false}
          variant="page"
          frame={(conversation, input) => (
            <>
              <section className="flex-1 pb-4">{conversation}</section>
              {/* Sticks above the bottom nav (clear of its round Add button) on
                  phones and to the foot of the screen on desktop; the page colour
                  behind it hides messages scrolling underneath. */}
              <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] lg:bottom-0 -mx-4 px-4 pt-2 pb-5 lg:pb-6 bg-page">
                {input}
              </div>
              {/* Room for the bottom nav itself, so the page can scroll the box clear of it. */}
              <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] lg:hidden" />
            </>
          )}
        />
      </div>
    </div>
  )
}
