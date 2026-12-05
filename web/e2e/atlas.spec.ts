import { test, expect, type Page } from '@playwright/test'

const hotspots = (page: Page) => page.getByRole('button', { name: /: \d+\/\d+ defence rounds$/ })
const panel = (page: Page) => page.getByRole('complementary', { name: 'Evidence for selected hotspot' })
const fraction = (label: string) => {
  const match = label.match(/(\d+)\/(\d+)/)!
  return { n: Number(match[1]), N: Number(match[2]) }
}

// Applied to every scenario, including errors raised while interacting with filters.
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('pageerror', error => errors.push(error.message))
  ;(page as Page & { atlasErrors: string[] }).atlasErrors = errors
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('Demo data: synthetic teams and maps, not real matches.')
  await expect(hotspots(page).first()).toBeVisible()
})

test.afterEach(async ({ page }) => {
  expect((page as Page & { atlasErrors: string[] }).atlasErrors).toEqual([])
})

test('loads in demo mode with the first team selected and labelled hotspots', async ({ page }) => {
  const firstTeam = page.getByRole('navigation', { name: 'Team and map' }).getByRole('button').first()
  await expect(firstTeam).toHaveClass('on')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText((await firstTeam.innerText()).trim())
  await expect(page.getByRole('img').locator('text').filter({ hasText: /^\d+\/\d+$/ }).first()).toBeVisible()
})

test('top hotspot opens one evidence row per counted round', async ({ page }) => {
  const top = hotspots(page).first()
  const { n } = fraction((await top.getAttribute('aria-label'))!)
  await top.click()
  await expect(panel(page)).toBeVisible()
  await expect(panel(page).locator('tbody').getByRole('row')).toHaveCount(n)
})

test('most repeated setup selects a hotspot', async ({ page }) => {
  const card = page.getByRole('button', { name: /^Most repeated setup:/ })
  await expect(card).toBeVisible()
  await card.click()
  await expect(panel(page)).toBeVisible()
  await expect(page.getByRole('img').locator('.spot.sel')).toHaveCount(1)
})

test('player filtering never increases hotspot counts or changes the denominator', async ({ page }) => {
  await page.getByRole('spinbutton').fill('1')
  const before = new Map((await hotspots(page).evaluateAll(elements => elements.map(e => e.getAttribute('aria-label')!)))
    .map(label => [label.split(': ')[0], fraction(label)]))
  const player = page.getByRole('combobox', { name: 'Player' })
  const options = await player.locator('option').allTextContents()
  expect(options.length).toBeGreaterThan(1)
  for (const name of options.slice(1)) {
    await player.selectOption({ label: name })
    await expect(player).toHaveValue(name)
    const labels = await hotspots(page).evaluateAll(elements => elements.map(e => e.getAttribute('aria-label')!))
    expect(labels.length).toBeGreaterThan(0)
    for (const label of labels) {
      const original = before.get(label.split(': ')[0])!
      expect(original).toBeDefined()
      expect(fraction(label).n).toBeLessThanOrEqual(original.n)
      expect(fraction(label).N).toBe(original.N)
    }
  }
})

test('a date beyond the demo sample shows an empty state', async ({ page }) => {
  await page.getByLabel('From', { exact: true }).fill('9999-12-31')
  await expect(page.getByText('No hotspot matches these filters.', { exact: true })).toBeVisible()
  await expect(hotspots(page)).toHaveCount(0)
})

test('the six-round team map has a warning headline', async ({ page }) => {
  await page.getByRole('button', { name: 'Demo Falcons', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo Falcons')
  await page.getByRole('tab', { name: /Demo-quarry 6r/ }).click()
  const warning = page.getByText(/^Not enough evidence for Demo Falcons on Demo-quarry: 6 defence rounds/)
  await expect(warning).toBeVisible()
  await expect(warning).toHaveClass(/headline/)
  await expect(warning).toHaveClass(/warn/)
})

test('a hotspot is reachable with Tab and opens with Enter', async ({ page }) => {
  const first = hotspots(page).first()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    if (await first.evaluate(element => element === document.activeElement)) break
  }
  await expect(first).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel(page)).toBeVisible()
})
