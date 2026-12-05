import { afterEach, expect, it, vi } from 'vitest'
import { loadIndex, loadOutline, loadTeam } from './data'

afterEach(() => vi.unstubAllGlobals())

it('falls back on a missing index and loads all assets from demo', async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce({ status: 404, ok: false })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ demo: true }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'demo-1' }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ outline: {} }) })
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
    .mockResolvedValueOnce({ ok: true, json: async () => ({ demo: true }) })
  vi.stubGlobal('fetch', fetcher)
  expect(await loadIndex()).toEqual({ demo: true })
  expect(fetcher.mock.calls[1][0]).toBe('/demo/index.json')
})
