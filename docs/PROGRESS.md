# Progress

Newest first. Each entry says what was done, how it was verified, and what's
known to be left.

## 2026-12-08 — Ollie chat page UX (done, 1.17.1)

- The newest message no longer hides behind the message box on phones
  (scroll margin on the end anchor; the box is sticky on a page-coloured
  strip above the bottom nav). The box sits at the bottom even when empty.
- Try again on failed answers that could work again (`canRetry`,
  `retryPlan`, store `truncate`): drops the failed turn and re-asks.
- Message box: one rounded field with Send inside, grows with the text,
  Enter sends, Shift+Enter adds a line, count from 400 characters.
- New chat moved to the page header; no second owl in the empty chat on
  the page (`variant="page"`); the conversation is a labelled `log`.

Checks: 427 unit tests, 41 Playwright runs (new `ollie.spec.ts`), lint,
typecheck, build; before/after screenshots at phone and desktop sizes.
Not checked in a browser: the private-folder chat sheet (same component).

## 2026-12-07 — Money: income, expenses, money on hand (done)

The owner asked for a basic tracker of current money for December: income and
expenses, no monthly view, and a way to clear it and start over. (An older
Money page was removed in 1.11.0; its entries still sit untouched under
`loan-tracker-money-entries` and are not read. The new one uses its own key.)
- `features/cash/`: `CashEntry` (income/expense, amount, note, date), store
  with add, undoable delete, and Clear all (confirmed, then undoable from the
  toast). Money on hand = income − expenses, summed in centavos.
- `/money` page in More and the sidebar; [+] on that page opens the entry form.
- New record type `cashEntries` through everything: data version 2
  (`MIGRATIONS[2]` adds an empty list), database version 2 (new table only),
  centavos, simple-storage key `loan-tracker-cash-entries`, move, backup
  section `cash`, restore (schema, merge with its own look-alike check,
  replace counts, preview row "Money"). Money entries count as existing data,
  so a restore never skips the merge choice over them.
- The old-copy fingerprint keeps to the seven original keys, so moved phones
  aren't told their old copy changed.
- Not included: Ollie can't see money entries; no Home widget.
- Separately fixed: two Ask Ollie summary tests broke once the real date
  passed their pinned date (`daysOverdue` reads the clock); the test file now
  pins the clock.

Bumping the data version means an undo-restore copy saved by 1.16 can no
longer be used (copies only work with the version that saved them).

Checks: 422 unit tests, 33 Playwright runs, lint, typecheck, build; the page
checked in a browser on a fresh port with synthetic entries (totals, reload,
clear, undo).

## 2026-11-27 — Phase 2, piece 2: Backup v2 (done)

Design `docs/superpowers/specs/2026-11-27-backup-v2-design.md`, plan
`docs/superpowers/plans/2026-11-27-backup-v2.md`.
- Backups are written as v2 files: format, app version, a section per module
  (loans, bills, savings, finance), and a SHA-256 check value. v0/v1 files
  still restore through the same upgrade-and-check path.
- Restoring opens a preview: who made the file, a damaged-file warning, per
  area new / already here / different, what each different record would
  leave out, held-back possible double entries, and merge (default) or
  replace with what it would remove. Private loans are counted, never named.
- Merge adds what's missing and keeps this phone's version; a record's
  children always come from the same place as the record. Both modes are
  undoable for 7 days; a merge doesn't count as backed up.
- Piece 1's old-copy file is now a v2 file carrying set-aside records.

A fresh reviewer read the branch ("with fixes"). Fixed, each with a test that
failed first: "use the file's version" never moves a loan out of the private
folder; a held-back line never names a private loan on this phone; replace now
lists what it changes on records in both and the income; a look-alike the file
itself shows is separate is added, not held back; the file's folder comes only
with private loans.

Deferred minors: older-shape records on simple storage read as "different"
when merging the phone's own export; the plan is read once when the preview
opens; small preview wording gaps (New column counts held-back records, toast
ignores replaced records, no "including 1 private loan" counts, an edited
payment reads as added + missing); checksum doesn't survive key sorting;
unknown fields inside known sections are dropped quietly; ARCHITECTURE.md
line 65 still describes the v1 export.

Checks: 402 unit tests, 33 Playwright runs, lint, typecheck, build.

## 2026-11-26 — Phase 2, piece 1: IndexedDB, centavos, start-up loading (done)

Design `docs/superpowers/specs/2026-11-26-storage-move-design.md`, plan
`docs/superpowers/plans/2026-11-26-storage-move.md`, summary in
`ARCHITECTURE.md` §4a.
- Money data moves by itself into the browser's database on the next start:
  checked record by record, written in one transaction, read back and compared
  to the centavo, then switched. The old keys are never written.
- Anything that would be set aside stops the automatic move; Settings lists it.
- Stores load once before the first screen and save each change through an
  ordered queue; a failed save shows a lasting banner.
- Restore and undo work on either storage. Settings has a Storage card (where,
  kept or not, space, not-sync note, move back / move forward, old-copy backup).
- Error screen if the database won't open; recovery screen if the browser
  emptied it.

A fresh reviewer read the whole branch ("with fixes"). Fixed, each with a test
that failed first: a second tab starting during the move no longer wipes
changes saved in the first; Move back saves the old copy (and set-aside
records) as a file first when it holds something the database doesn't; the
undo-restore copy follows the data exactly; earlier-format safety copies are
converted, not deleted; a start-up failure shows the error screen, never a
blank page.

Deferred minors: Ollie may celebrate one old payment on a first run; typed
amounts aren't rounded in memory until reload; the move stores the checked
record (defaults filled in); no view of set-aside records after Move anyway;
the old-window notice can't be dismissed; raw browser error text on a failed
move; a database that opens after the timeout stays open.

Checks: 367 unit tests, 27 Playwright runs (phone, desktop, offline), lint,
typecheck, build. Known left: Backup v2 (merge, duplicates) and
snooze/dismiss + activity log are pieces 2 and 3.

## 2026-11-26 — Final review of the branch (done)

A fresh reviewer read the whole branch (Phase 1a + 1b–1e): "ready with fixes".
Fixed, each with a test that failed first:
- **Offline / blank screen:** pages load on demand, but the service worker
  only cached what had been fetched, and there was no error boundary. Now the
  build pre-caches every file (`build/precache.ts`), the worker's cache
  fallback ignores `Vary` (module scripts never matched before), a page error
  boundary offers Reload, and an old tab after an update reloads once by itself.
  New Playwright `offline` project opens every page offline against the build.
- **Restore safety copy:** kept unless the old data is fully back (storage
  full mid-undo used to delete it); versioned; offered for 7 days, then deleted.

Then the minor findings, each with a test first:
- Restore drops payments/transactions whose loan, bill or goal was left out.
- Undo also puts back the last-backup date, so the 30-day reminder returns.
- Settings' "Undo last restore" updates when undo happens from the toast.
- Add from a private loan's page saves the new loan in the folder.
- Old `#/calendar?y=&m=` links keep their month; Customize Home reorder has an e2e test.
- "Today" refreshes when the app comes back to the foreground; Ollie shares the due list's clock.
- Dead `upcomingPayments` removed; the chat no longer suggests a spending question.

Checks: 279 unit tests, 19 Playwright runs (phone, desktop, offline), lint,
typecheck, build.

## 2026-11-26 — Phase 1b–1e: Life OS shell (done)

Spec `docs/superpowers/specs/2026-11-26-life-os-shell-design.md`, plan
`docs/superpowers/plans/2026-11-26-life-os-shell.md`. Owner decisions: loan
list stays on Home (option A); Ollie reminds about bills too.

- **Core:** `core/time` (local dates, `useToday`), `core/money` + `core/locale`
  (fixed PHP / en-PH), `core/settings` (Home layout, sidebar), `core/deadlines`
  (loans + bills in one list, via a React context), `core/modules` (ModuleDef + registry).
- **Shell:** `AppShell` layout route; phones get Home / Planner / [+] / Ollie /
  More, desktop (lg) a collapsible sidebar; [+] opens an Add menu or the page's
  own form on Bills, Savings and the private folder; reminders bell (overdue +
  today); Sheets close on Escape and manage focus; pages load on demand.
- **Home:** widgets (Due soon, Money summary, Financial health, Savings, Your
  loans) in the owner's order; Customize Home; empty widgets hide themselves.
- **Planner:** agenda (Overdue / Today / This week / Later, 30 days) + Calendar
  tab; old `#/calendar` redirects. **What-if** replaces the old loan Planner at `/what-if`.
- **Ollie:** own page with the chat; due reminders now include bills; prompt
  names the new screens and points to What-if.
- **Tests (before review fixes):** 264 unit tests; 12 Playwright smoke tests (phone 390px and desktop
  1280px); new `e2e.yml` workflow (no deploy). Main bundle 304 kB (was 497 kB).

Verified manually on desktop with synthetic data on a fresh port: Home
widgets, Customize persistence, Add menu + Escape + focus return, Bills
context add, sidebar collapse, Planner agenda/calendar, Ollie page offline
message. Phone layout verified by Playwright only (no real-phone pass yet).

**Known, not done**
- A real-phone pass (safe areas, thumb reach, airplane mode) before merging.

## 2026-11-26 — Phase 1a: data-safety fixes (done)

Decisions applied (owner said "go with your recommendations"): safety fixes
first; nav = Home / Planner / [+] / Ollie / More; the loan calculator becomes
"What-if"; AI endpoint gets a passphrase + required Upstash (Phase 4);
centavos conversion in Phase 2; zod/date-fns/Playwright/dexie approved.

| Finding | Change | Verified |
|---|---|---|
| D1 month-end dates | `core/time/addMonthsClamped`, used by the schedule, end date, debt-free date, mark-as-paid, notifications, planner, loan form | Unit tests (Jan 31 → Feb 28 → Mar 31, leap year, year rollover); real app shows Feb 28 / Mar 31 |
| D2 partial replace, non-atomic | `writeRestore`: safety copy first, writes every section, puts everything back on any failure; missing sections become empty | Unit tests incl. simulated quota failure; real app: loan-only file replaced loans, bills, goals and income |
| D3 no way back | `undoRestore` + Settings "Undo last restore" (with confirmation) + UNDO on the toast | Unit tests; real app: undo restored all sections and removed the copy |
| D4 weak validation | zod schemas per feature (`loanSchema`, `billSchema`, `savingsSchema`); bad and duplicate records skipped and counted in the confirmation | Unit tests; real app showed "1 record … will be left out" |
| D6 two monthly figures | `monthlyLoanPayments()` everywhere; the health score now uses the billed amount, as the app already told users | Unit tests incl. off-schedule loan |
| Dependency advisory | react-router 7.18.7; prod `npm audit` clean | Full suite + build |
| Bundle | Restore validation lazy-loaded (`prepareRestore.ts`, 25 kB gzip chunk) | Main bundle 497 kB (baseline 493 kB) |

Checks at the end: `tsc -b` clean, eslint clean, 222/222 tests, build OK, no
console errors.

**Behaviour changes the owner will notice**
- Loans starting on the 29th–31st show different (correct) due dates; past
  payment records keep their stored dates.
- The financial health score changes for any loan whose billed monthly
  differs from its amount/rate/tenure (it now uses the billed figure).
- Restoring an old loan-only backup now clears bills and savings goals (it's a
  full replace), but can be undone.

**Known, not done**
- Dev-only tooling advisories remain in `npm audit` (not shipped to users).
- date-fns not added yet: one clamped month helper covered every need so far.
- Remaining Phase 1: 1b core layer (money, settings, module registry),
  1c app shell + nav, 1d dashboard v2, 1e unified reminders, Playwright smoke tests.

## 2026-11-26 — Phase 0: audit (done)

`docs/ARCHITECTURE.md`, `docs/ROADMAP.md`. Baseline: lint clean, 190/190
tests, build OK (493 kB).
