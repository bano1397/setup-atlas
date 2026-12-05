import { useEffect, useMemo, useState } from 'react'
import { loadIndex, loadOutline, loadTeam } from './data'
import { EvidencePanel } from './EvidencePanel'
import { filterTeamMap, playersForMap } from './filters'
import { mostRepeatedSetup } from './setups'
import { MapView } from './MapView'
import { MIN_DEFENCE_ROUNDS, MIN_MAPS, SELF_SCOUT_TEAM, headline, sampleIsUsable, titleCase, visibleHotspots } from './insight'
import type { AtlasIndex, Outline, TeamDoc } from './types'

const KINDS = ['trap', 'wall', 'camera', 'deployable'] as const

type Load<T> = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; value: T }

export default function App() {
  const [index, setIndex] = useState<Load<AtlasIndex>>({ state: 'loading' })
  const [teamId, setTeamId] = useState<string | null>(null)
  const [team, setTeam] = useState<Load<TeamDoc> | null>(null)
  const [map, setMap] = useState<string | null>(null)
  const [outline, setOutline] = useState<Load<Outline> | null>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [player, setPlayer] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  useEffect(() => { setPlayer('') }, [teamId, map])
  const [minRounds, setMinRounds] = useState(4)
  const [kinds, setKinds] = useState<Set<string>>(new Set(KINDS))

  useEffect(() => {
    loadIndex()
      .then((value) => {
        setIndex({ state: 'ready', value })
        const self = value.teams.find((t) => t.name === SELF_SCOUT_TEAM)
        setTeamId(self?.id ?? value.teams[0]?.id ?? null)
      })
      .catch((e: Error) => setIndex({ state: 'error', message: e.message }))
  }, [])

  useEffect(() => {
    if (!teamId) return
    setTeam({ state: 'loading' })
    setSelected(null)
    loadTeam(teamId)
      .then((value) => {
        setTeam({ state: 'ready', value })
        const best = Object.entries(value.maps).sort((a, b) => b[1].defenceRounds - a[1].defenceRounds)[0]
        setMap((m) => (m && value.maps[m] ? m : best?.[0] ?? null))
      })
      .catch((e: Error) => setTeam({ state: 'error', message: e.message }))
  }, [teamId])

  useEffect(() => {
    if (!map) return
    setOutline({ state: 'loading' })
    setSelected(null)
    loadOutline(map)
      .then((value) => setOutline({ state: 'ready', value }))
      .catch((e: Error) => setOutline({ state: 'error', message: e.message }))
  }, [map])

  const teams = index.state === 'ready' ? index.value.teams : []
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return teams.filter((t) => !q || t.name.toLowerCase().includes(q)).slice(0, 60)
  }, [teams, query])

  if (index.state === 'loading') return <div className="full">Loading scouting data…</div>
  if (index.state === 'error')
    return (
      <div className="full error" role="alert">
        <h1>No scouting data found</h1>
        <p>Build it first from your local clone of the official GRID starter repo:</p>
        <pre>cd pipeline{'\n'}python3 -m setup_atlas build --data ../../grid-data/stl-hackathon-2026-grid-starter</pre>
        <p className="muted">{index.message}</p>
      </div>
    )

  const teamDoc = team?.state === 'ready' ? team.value : null
  const rawMap = teamDoc && map ? teamDoc.maps[map] : null
  const players = rawMap ? playersForMap(rawMap) : []
  const tm = rawMap ? filterTeamMap(rawMap, { player, from, to }) : null
  const setup = tm ? mostRepeatedSetup(tm) : null
  const spots = tm ? visibleHotspots(tm, { minRounds, kinds }) : []
  const spot = tm && selected ? spots.find((h) => h.id === selected) ?? null : null
  const isSelf = teamDoc?.name === SELF_SCOUT_TEAM

  return (
    <><div hidden={!index.value.demo} role="status" style={{ padding: 12, background: '#ffe69a', color: '#222', textAlign: 'center' }}>Demo data: synthetic teams and maps, not real matches.</div><div className="app">
      <nav className="side" aria-label="Team and map">
        <div className="brand"><span className="mark" aria-hidden>◆</span> Setup Atlas</div>
        <label className="search">
          <span>Team</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search teams" />
        </label>
        <ul className="teams">
          {filtered.map((t) => (
            <li key={t.id}>
              <button className={t.id === teamId ? 'on' : ''} onClick={() => setTeamId(t.id)}>
                <span>{t.name}</span>
                {t.name === SELF_SCOUT_TEAM && <em className="self">Self-scout</em>}
              </button>
            </li>
          ))}
          {filtered.length === 0 && <li className="muted pad">No team matches “{query}”.</li>}
        </ul>
        <footer className="muted small">
          {index.value.build.series} series · rule: {MIN_DEFENCE_ROUNDS}+ defence rounds and {MIN_MAPS}+ maps before a pattern is shown
        </footer>
      </nav>

      <main className="main">
        {team?.state === 'loading' && <div className="full">Loading team…</div>}
        {team?.state === 'error' && <div className="full error" role="alert">{team.message}</div>}
        {teamDoc && (
          <>
            <header className="top">
              <div>
                <p className="eyebrow">{isSelf ? 'Self-scout' : 'Opponent scout'} · Defensive sentinel utility</p>
                <h1>{teamDoc.name}</h1>
              </div>
              <div className="maps" role="tablist" aria-label="Maps">
                {Object.entries(teamDoc.maps)
                  .sort((a, b) => b[1].defenceRounds - a[1].defenceRounds)
                  .map(([m, v]) => (
                    <button key={m} role="tab" aria-selected={m === map} className={m === map ? 'on' : ''}
                            onClick={() => setMap(m)}>
                      {titleCase(m)} <span className={sampleIsUsable(v) ? 'n' : 'n thin'}>{v.defenceRounds}r · {v.maps}m</span>
                    </button>
                  ))}
              </div>
            </header>
            {tm && map && <p className={`headline ${sampleIsUsable(tm) ? '' : 'warn'}`}>{headline(teamDoc.name, map, tm)}</p>}
            {setup && tm && <button className="setup-card" onClick={() => {
              const first = tm.hotspots.find(h => h.id === setup.hotspotIds[0])!
              setMinRounds(n => Math.min(n, first.rounds))
              setKinds(current => new Set([...current, first.kind]))
              setSelected(first.id)
            }}>
              Most repeated setup: {setup.hotspotIds.map(id => {
                const rank = tm.hotspots.findIndex(h => h.id === id) + 1
                return `${tm.hotspots[rank - 1].abilityName} #${rank}`
              }).join(' + ')} in {setup.rounds}/{setup.defenceRounds} defence rounds
            </button>}
            <div className="controls">
              <label>Player <select value={player} onChange={e => setPlayer(e.target.value)}>
                <option value="">All</option>
                {players.map(p => <option key={p} value={p}>{p}</option>)}
              </select></label>
              <label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
              <label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
              <label>Show hotspots seen in at least
                <input type="number" min={1} max={20} value={minRounds}
                       onChange={(e) => setMinRounds(Math.max(1, Number(e.target.value) || 1))} /> rounds</label>
              <fieldset>
                <legend className="sr">Utility type</legend>
                {KINDS.map((k) => (
                  <label key={k} className="chip">
                    <input type="checkbox" checked={kinds.has(k)} onChange={() => {
                      const n = new Set(kinds); if (n.has(k)) n.delete(k); else n.add(k); setKinds(n)
                    }} /> <span className={`dot ${k}`} /> {k}
                  </label>
                ))}
              </fieldset>
            </div>
            <section className="stage">
              {outline?.state === 'loading' && <div className="full">Drawing map…</div>}
              {outline?.state === 'error' && <div className="full error" role="alert">{outline.message}</div>}
              {outline?.state === 'ready' && tm && (
                <MapView outline={outline.value} teamMap={tm} hotspots={spots} selected={selected} onSelect={setSelected} />
              )}
              {tm && spots.length === 0 && <p className="empty">No hotspot matches these filters.</p>}
              <p className="legend muted small">Map outline drawn from recorded player positions, no game artwork. Numbers are distinct defence rounds / all defence rounds this team played on this map.</p>
            </section>
          </>
        )}
      </main>
      {spot && tm && <EvidencePanel spot={spot} teamMap={tm} onClose={() => setSelected(null)} />}
    </div></>
  )
}
