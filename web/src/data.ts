import type { AtlasIndex, Outline, TeamDoc } from './types'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`)
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return (await res.json()) as T
}

export const loadIndex = () => get<AtlasIndex>('index.json')
export const loadTeam = (id: string) => get<TeamDoc>(`teams/${encodeURIComponent(id)}.json`)
export const loadOutline = (map: string) =>
  get<{ map: string; outline: Outline }>(`maps/${encodeURIComponent(map)}.json`).then((d) => d.outline)
