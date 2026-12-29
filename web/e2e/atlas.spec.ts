import { test, expect, type Page } from '@playwright/test'

const hotspots = (page: Page) => page.getByRole('button', { name: /: \d+\/\d+ defence rounds$/ })
const panel = (page: Page) => page.getByRole('complementary', { name: 'Evidence for selected hotspot' })
const fraction = (label: string) => {
  const match = label.match(/(\d+)\/(\d+)/)!
  return { n: Number(match[1]), N: Number(match[2]) }
}
const labels = (page: Page) => hotspots(page).evaluateAll((all) => all.map((e) => e.getAttribute('aria-label')!))
const openTeam = async (page: Page, name: string) => {
  await page.getByRole('navigation').getByRole('button', { name }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
}
const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const list: string[] = []
  errors.set(page, list)
  page.on('console', (message) => { if (message.type() === 'error') list.push(message.text()) })
  page.on('pageerror', (error) => list.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Demo data: synthetic teams and maps, not real matches.')
  await expect(hotspots(page).first()).toBeVisible()
})

test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
})

test('opens on the self-scout team in demo mode, with nothing cut off', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Comets')
  await expect(page.locator('.teams [aria-current=true]')).toContainText('Self-scout')
  await expect(page.locator('.spot .count').first()).toHaveText(/^\d+\/\d+$/)
  const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.getByText("Setup Atlas isn't endorsed by Riot Games")).toBeInViewport({ ratio: 1 })
})

test('headline, top hotspot and evidence rows all agree', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  const label = (await labels(page))[0]
  const { n, N } = fraction(label)
  const cell = label.match(/ at ([A-H]\d):/)![1]
  await expect(page.locator('.headline')).toContainText(`from ${cell} in ${n}/${N} defence rounds (${Math.round((n / N) * 100)}%)`)
  await hotspots(page).first().click()
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText(`from ${cell}`)
  await expect(panel(page).locator('tbody').getByRole('row')).toHaveCount(n)
})

test('a hotspot is drawn in the grid cell it is named after', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  const wrong = await page.evaluate(() => {
    const box = (e: Element) => e.getBoundingClientRect()
    const texts = [...document.querySelectorAll('.grid text')]
    const near = (match: RegExp, at: number, middle: (r: DOMRect) => number) => texts.filter((t) => match.test(t.textContent!))
      .sort((a, b) => Math.abs(middle(box(a)) - at) - Math.abs(middle(box(b)) - at))[0].textContent!
    return [...document.querySelectorAll('.spot')].filter((spot) => {
      const c = box(spot.querySelector('circle')!)
      const name = near(/[A-H]/, c.x + c.width / 2, (r) => r.x + r.width / 2) + near(/\d/, c.y + c.height / 2, (r) => r.y + r.height / 2)
      return !spot.getAttribute('aria-label')!.includes(` at ${name}:`)
    }).length
  })
  expect(wrong).toBe(0)
})

test('most repeated setup highlights exactly the two hotspots it names', async ({ page }) => {
  const card = page.getByRole('button', { name: /^Most repeated setup:/ })
  const text = await card.innerText()
  await page.getByRole('checkbox', { name: 'trap' }).uncheck() // the card must bring hidden hotspots back
  await card.click()
  await expect(page.locator('.spot.pair')).toHaveCount(2)
  const named = text.match(/setup: (.*) in \d+\//)![1].split(' + ').sort()
  const shown = await page.locator('.spot.pair').evaluateAll((all) => all.map((e) =>
    e.getAttribute('aria-label')!.replace(/^\w+ (.*) at (\w\d):.*/, '$1 $2')))
  expect(shown.sort()).toEqual(named)
  await card.click()
  await expect(page.locator('.spot.pair')).toHaveCount(0)
})

test('a player filter lowers n and never changes N', async ({ page }) => {
  await openTeam(page, 'Demo Falcons') // two players use sentinel utility
  await page.getByRole('spinbutton').fill('1')
  const total = (list: string[]) => list.reduce((sum, l) => sum + fraction(l).n, 0)
  const before = await labels(page)
  const player = page.getByRole('combobox', { name: 'Player' })
  const names = (await player.locator('option').allTextContents()).slice(1)
  expect(names.length).toBeGreaterThan(1)
  for (const name of names) {
    await player.selectOption({ label: name })
    const after = await labels(page)
    expect(total(after)).toBeGreaterThan(0)
    expect(total(after)).toBeLessThan(total(before))
    expect(new Set(after.map((l) => fraction(l).N))).toEqual(new Set(before.map((l) => fraction(l).N)))
    await expect(page.locator('.headline')).toContainText(name)
  }
})

test('dates: empty and reversed ranges are explained, and filters clear', async ({ page }) => {
  const original = await page.locator('.headline').innerText()
  await page.getByLabel('From', { exact: true }).fill('2027-12-31')
  await expect(page.getByText('No hotspot matches these filters.', { exact: true })).toBeVisible()
  await page.getByLabel('To', { exact: true }).fill('2026-01-01')
  await expect(page.locator('.headline')).toContainText('after the To date')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.headline')).toHaveText(original)
})

test('the headline follows the visible hotspots', async ({ page }) => {
  for (const kind of ['trap', 'wall', 'camera', 'deployable']) await page.getByRole('checkbox', { name: kind }).uncheck()
  await expect(page.locator('.headline')).toContainText('No placement by Demo Comets')
})

test('a thin sample warns and never shows a percentage, setup or brief', async ({ page }) => {
  await openTeam(page, 'Demo Kestrels')
  const warning = page.getByText(/^Not enough evidence for Demo Kestrels on \w+: 7 defence rounds over 1 game /)
  await expect(warning).toHaveClass(/warn/)
  await expect(page.getByRole('button', { name: /^Most repeated setup/ })).toHaveCount(0)
  await hotspots(page).first().click()
  await expect(panel(page)).toContainText('Not enough evidence')
  await expect(panel(page).locator('.big')).not.toContainText('%')
  await page.getByRole('button', { name: 'Open match brief' }).click()
  await expect(page.getByText(/^Not enough evidence for a brief/)).toBeVisible()
  await expect(page.locator('.brief li')).toHaveCount(0)
})

test('match brief lists three habits and links back to the evidence', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  await page.getByRole('button', { name: 'Open match brief' }).click()
  const items = page.locator('.brief li')
  await expect(items).toHaveCount(3)
  const { n } = fraction(await items.first().innerText())
  await items.first().getByRole('button', { name: `Show the ${n} rounds on the map` }).click()
  await expect(panel(page).locator('tbody').getByRole('row')).toHaveCount(n)
})

test('a habit change is flagged, and one click limits everything to recent games', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  await page.getByRole('tab', { name: /Quarry/ }).click()
  const note = page.locator('.shift')
  const [, name, cell, n, total] = (await note.innerText()).match(/change\. (.+?) from (\w+): (\d+)\/(\d+)/)!
  await note.getByRole('button', { name: 'Use only recent games' }).click()
  await expect(page.locator(`.spot[aria-label$="${name} at ${cell}: ${n}/${total} defence rounds"]`)).toBeVisible()
  await expect(note).toHaveCount(0)
})

test('the headline and the brief name the same top habit, whatever the map filters are', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'camera' }).uncheck()
  await page.getByRole('spinbutton').fill('60')
  await page.getByRole('button', { name: 'Open match brief' }).click()
  const first = page.locator('.brief li').first()
  const { n, N } = fraction(await first.locator('.count').innerText())
  await expect(page.locator('.headline')).toContainText(`${await first.getByRole('heading').innerText()} in ${n}/${N}`)
})

test('hiding half of the setup clears its highlight', async ({ page }) => {
  const card = page.getByRole('button', { name: /^Most repeated setup:/ })
  await card.click()
  await expect(page.locator('.spot.pair')).toHaveCount(2)
  await page.getByRole('checkbox', { name: 'trap' }).uncheck()
  await expect(page.locator('.spot.pair')).toHaveCount(0)
  await expect(card).toHaveAttribute('aria-pressed', 'false')
})

test('Clear filters keeps keyboard focus on the filters', async ({ page }) => {
  await page.getByRole('spinbutton').fill('2')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('combobox', { name: 'Player' })).toBeFocused()
})

test('printing the map view is not blank', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  await page.getByRole('tab', { name: /Quarry/ }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.headline')).toBeVisible()
  await expect(page.locator('.spot .count').first()).toHaveCSS('fill', 'rgb(232, 237, 242)') // light text on the dark map
  await expect(page.locator('.spot').first()).toBeVisible()
  await page.emulateMedia({ media: null })
  await page.getByRole('button', { name: 'Open match brief' }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.shift')).toBeVisible() // a printed brief keeps the warning
})

test('at tablet width the evidence panel does not cover the map', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await hotspots(page).first().click()
  const map = (await page.locator('.stage').boundingBox())!
  const side = (await panel(page).boundingBox())!
  expect(side.x >= map.x + map.width || side.y >= 900 * 0.6).toBe(true)
})

test('a slow answer for an old team never replaces the current one', async ({ page }) => {
  await page.route('**/teams/demo-5.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600))
    await route.continue()
  })
  const nav = page.getByRole('navigation')
  const late = page.waitForResponse('**/teams/demo-5.json')
  await nav.getByRole('button', { name: 'Demo Tide' }).click()
  await nav.getByRole('button', { name: 'Demo Lanterns' }).click()
  await late
  await page.waitForTimeout(100)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Lanterns')
  await expect(hotspots(page).first()).toHaveAttribute('aria-label', /Vyse/)
})

test('keyboard: Tab to a hotspot, Enter opens, Escape closes and returns focus', async ({ page }) => {
  const first = hotspots(page).first()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    if (await first.evaluate((element) => element === document.activeElement)) break
  }
  await expect(first).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close evidence' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(first).toBeFocused()
})

test('arrow keys move between map tabs', async ({ page }) => {
  const [first, second] = [page.getByRole('tab').nth(0), page.getByRole('tab').nth(1)]
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeFocused()
  await expect(second).toHaveAttribute('aria-selected', 'true')
})

test('teams stay reachable at 200% zoom size', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await openTeam(page, 'Demo Lanterns')
})

test('Clear filters brings back every utility type', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'camera' }).uncheck()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('checkbox', { name: 'camera' })).toBeChecked()
})

test('changing the map resets the player', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Player' }).selectOption({ index: 1 })
  await page.getByRole('tab').nth(1).click()
  await expect(page.getByRole('combobox', { name: 'Player' })).toHaveValue('')
})

test('changing the team resets the filters', async ({ page }) => {
  await page.getByLabel('From', { exact: true }).fill('2027-12-31')
  await openTeam(page, 'Demo Tide')
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('')
})

test('a thin sample ignores the minimum-rounds filter', async ({ page }) => {
  await page.getByLabel('From', { exact: true }).fill('2026-02-21')
  await expect(page.locator('.headline')).toHaveClass(/warn/)
  expect(Math.min(...(await labels(page)).map((l) => fraction(l).n))).toBeLessThan(4)
})

test('the brief can show a habit the filters had hidden', async ({ page }) => {
  await page.getByRole('spinbutton').fill('60')
  await page.getByRole('button', { name: 'Open match brief' }).click()
  await page.getByRole('button', { name: /^Show the/ }).first().click()
  await expect(panel(page)).toBeVisible()
})

test('a slow map never replaces the current one', async ({ page }) => {
  const other = page.getByRole('tab', { selected: false })
  const slow = (await other.innerText()).split(' ')[0].toLowerCase()
  const before = await page.locator('.outline').innerHTML()
  await page.route(`**/maps/${slow}.json`, async (route) => { await new Promise((r) => setTimeout(r, 400)); await route.continue() })
  const late = page.waitForResponse(`**/maps/${slow}.json`)
  await other.click()
  await page.getByRole('tab', { selected: false }).click()
  await late
  await page.waitForTimeout(100)
  expect(await page.locator('.outline').innerHTML()).toBe(before)
})

test('demo banner opens the habit-change example with the keyboard at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const link = page.getByRole('button', { name: 'See a team that changed its habit' })
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Tide')
  await expect(page.getByRole('tab', { name: /Quarry/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('note')).toContainText('Habit change.')
  await expect(page.getByRole('status')).toHaveText('Demo data: synthetic teams and maps, not real matches.')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.emulateMedia({ media: 'print' })
  await expect(link).toBeHidden()
})

test('demo banner returns from the same team brief and clears filters and search', async ({ page }) => {
  await openTeam(page, 'Demo Tide')
  await page.getByRole('button', { name: 'Open match brief' }).click()
  await page.getByLabel('From', { exact: true }).fill('2027-12-31')
  await page.getByPlaceholder('Search teams').fill('Tide')
  await page.getByRole('button', { name: 'See a team that changed its habit' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Tide')
  await expect(page.getByRole('tab', { name: /Quarry/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('button', { name: 'Open match brief' })).toBeVisible()
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('')
  await expect(page.getByPlaceholder('Search teams')).toHaveValue('')
  await expect(page.getByRole('note')).toContainText('Habit change.')
})
