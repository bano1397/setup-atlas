import { afterEach, expect, it, vi } from 'vitest'
import { loadIndex, loadOutline, loadTeam } from './data'

const json = new Headers({ 'content-type': 'application/json' })

afterEach(() => vi.unstubAllGlobals())

it('falls back on a missing index and loads all assets from demo', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ ok: true, headers: json, json: async () => ({ demo: true }) })
    .mockResolvedValueOnce({ ok: true, headers: json, json: async () => ({ id: 'demo-1' }) })
    .mockResolvedValueOnce({ ok: true, headers: json, json: async () => ({ outline: {} }) })
  vi.stubGlobal('fetch', fetcher)
  expect(await loadIndex()).toEqual({ demo: true })
  await loadTeam('demo-1')
  await loadOutline('demo-harbor')
  expect(fetcher.mock.calls.map(c => c[0])).toEqual([
    '/data/index.json', '/demo/index.json', '/demo/teams/demo-1.json', '/demo/maps/demo-harbor.json',
  ])
})

it('keeps server errors visible', async () => {
  const fetcher = vi.fn().mockResolvedValue({ status: 500, ok: false })
  vi.stubGlobal('fetch', fetcher)
  await expect(loadIndex()).rejects.toThrow('HTTP 500')
  expect(fetcher).toHaveBeenCalledTimes(1)
})

it('falls back when a dev server answers the missing index with HTML', async () => {
  const html = { status: 200, ok: true, headers: new Headers({ 'content-type': 'text/html' }) }
  const fetcher = vi.fn()
    .mockResolvedValueOnce(html)
    .mockResolvedValueOnce({ ok: true, headers: json, json: async () => ({ demo: true }) })
  vi.stubGlobal('fetch', fetcher)
  expect(await loadIndex()).toEqual({ demo: true })
  expect(fetcher.mock.calls[1][0]).toBe('/demo/index.json')
})

it('production builds go straight to the demo and never ask for licensed data', async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, headers: json, json: async () => ({ demo: true }) })
  vi.stubGlobal('fetch', fetcher)
  await loadIndex(true)
  expect(fetcher.mock.calls.map(c => c[0])).toEqual(['/demo/index.json'])
})

it('explains a missing team file instead of showing a JSON parse error', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, ok: true, headers: new Headers({ 'content-type': 'text/html' }) }))
  await expect(loadTeam('x')).rejects.toThrow('the file is missing')
})

it('a dropped connection and a damaged file give readable errors', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  await expect(loadTeam('x')).rejects.toThrow('Check your connection')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{', { headers: { 'content-type': 'application/json' } })))
  await expect(loadTeam('x')).rejects.toThrow('the file is damaged')
})
