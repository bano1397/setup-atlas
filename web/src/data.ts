import type { AtlasIndex, Outline, TeamDoc } from './types'

let source = 'data'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}${source}/${path}`)
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return (await res.json()) as T
}

export async function loadIndex(): Promise<AtlasIndex> {
  source = 'data'
  const res = await fetch(`${import.meta.env.BASE_URL}data/index.json`)
  // Dev servers answer a missing file with index.html (200), so check the type too.
  const isJson = (res.headers?.get('content-type') ?? '').includes('json')
  if (res.status === 404 || (res.ok && !isJson)) {
    source = 'demo'
    return get<AtlasIndex>('index.json')
  }
  if (!res.ok) throw new Error(`index.json: HTTP ${res.status}`)
  return res.json() as Promise<AtlasIndex>
}
export const loadTeam = (id: string) => get<TeamDoc>(`teams/${encodeURIComponent(id)}.json`)
export const loadOutline = (map: string) =>
  get<{ map: string; outline: Outline }>(`maps/${encodeURIComponent(map)}.json`).then((d) => d.outline)
