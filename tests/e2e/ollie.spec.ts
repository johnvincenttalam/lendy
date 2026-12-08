import { test, expect } from '@playwright/test'
import type { Page, Route } from '@playwright/test'

/** Answers Ask Ollie from a script, so no real model is called. */
async function scriptAnswers(page: Page, replies: Array<(route: Route) => Promise<void>>) {
  let n = 0
  await page.route('**/api/ask', (route) => (replies[n++] ?? replies[replies.length - 1])(route))
}
const answer = (text: string) => (route: Route) =>
  route.fulfill({ contentType: 'application/json', body: JSON.stringify({ answer: text }) })
const rateLimited = (route: Route) =>
  route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: 'rate-limit', retryAfter: 30 }) })

const chat = (page: Page) => page.getByRole('log', { name: 'Chat with Ollie' })
const input = (page: Page) => page.getByLabel('Ask Ollie a question')

async function ask(page: Page, question: string) {
  await input(page).fill(question)
  await input(page).press('Enter')
}

test('the newest message is never hidden behind the message box', async ({ page }) => {
  await scriptAnswers(page, [answer('Your biggest loan is **Phone**.\n\n- 2 of 6 paid\n- Next due Dec 15')])
  await page.goto('/#/ollie')
  for (let i = 1; i <= 4; i++) {
    await ask(page, `Question ${i}?`)
    await expect(chat(page).getByText('Next due Dec 15')).toHaveCount(i)
  }
  const last = chat(page).getByText('Next due Dec 15').last()
  const box = page.locator('form', { has: input(page) })
  await expect(async () => {
    const lastBox = (await last.boundingBox())!
    const formBox = (await box.boundingBox())!
    expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(formBox.y)
  }).toPass()
})

test('a failed answer can be tried again without asking twice', async ({ page }) => {
  await scriptAnswers(page, [rateLimited, answer('Nothing is due this week.')])
  await page.goto('/#/ollie')
  await ask(page, "What's due this week?")
  await expect(chat(page).getByText(/answered a lot of questions/)).toBeVisible()

  await chat(page).getByRole('button', { name: 'Try again' }).click()
  await expect(chat(page).getByText('Nothing is due this week.')).toBeVisible()
  await expect(chat(page).getByText(/answered a lot of questions/)).toHaveCount(0)
  await expect(chat(page).getByText("What's due this week?")).toHaveCount(1)
})

test('Shift+Enter adds a line; Enter sends', async ({ page }) => {
  await scriptAnswers(page, [answer('Got it.')])
  await page.goto('/#/ollie')
  await input(page).fill('First line')
  await input(page).press('Shift+Enter')
  await input(page).pressSequentially('second line')
  await expect(input(page)).toHaveValue('First line\nsecond line')
  await input(page).press('Enter')
  await expect(chat(page).getByText('Got it.')).toBeVisible()
  await expect(input(page)).toHaveValue('')
})

test('New chat in the header starts over', async ({ page }) => {
  await scriptAnswers(page, [answer('Hello!')])
  await page.goto('/#/ollie')
  await expect(page.getByRole('button', { name: 'New chat' })).toHaveCount(0)
  await ask(page, 'hi')
  await expect(chat(page).getByText('Hello!')).toBeVisible()
  await page.getByRole('button', { name: 'New chat' }).click()
  await expect(chat(page).getByText('Hello!')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Biggest loan?' })).toBeVisible()
})
