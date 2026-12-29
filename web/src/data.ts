import type { AtlasIndex, Outline, TeamDoc } from './types'

let source = 'data'

const isJson = (res: Response) => (res.headers?.get('content-type') ?? '').includes('json')

/** Turns browser wording such as "Failed to fetch" into something a coach can act on. */
async function request(path: string, folder: string): Promise<Response> {
  try {
    return await fetch(`${import.meta.env.BASE_URL}${folder}/${path}`)
  } catch {
    throw new Error(`Could not load ${path}. Check your connection and try again.`)
  }
}

async function parse<T>(res: Response, path: string): Promise<T> {
  try {
    return (await res.json()) as T
  } catch {
    throw new Error(`Could not load ${path}: the file is damaged.`)
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await request(path, source)
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status}).`)
  // Some servers answer a missing file with index.html and status 200.
  if (!isJson(res)) throw new Error(`Could not load ${path}: the file is missing.`)
  return parse<T>(res, path)
}

export async function loadIndex(production = import.meta.env.PROD): Promise<AtlasIndex> {
  // Production builds never contain licensed data, so they always use the demo.
  source = production ? 'demo' : 'data'
  if (!production) {
    const res = await request('index.json', 'data')
    if (res.status === 404 || (res.ok && !isJson(res))) source = 'demo'
    else if (!res.ok) throw new Error(`Could not load index.json (HTTP ${res.status}).`)
    else return parse<AtlasIndex>(res, 'index.json')
  }
  return get<AtlasIndex>('index.json')
}
export const loadTeam = (id: string) => get<TeamDoc>(`teams/${encodeURIComponent(id)}.json`)
export const loadOutline = (map: string) =>
  get<{ map: string; outline: Outline }>(`maps/${encodeURIComponent(map)}.json`).then((d) => d.outline)
