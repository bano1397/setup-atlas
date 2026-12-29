import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { loadIndex, loadOutline, loadTeam } from './data'
import { EvidencePanel } from './EvidencePanel'
import { filterTeamMap, playersForMap } from './filters'
import { cellName, mapGrid } from './grid'
import { mostRepeatedSetup } from './setups'
import { MapView } from './MapView'
import { habitShift } from './brief'
import { MatchBrief } from './MatchBrief'
import { MIN_DEFENCE_ROUNDS, MIN_MAPS, headline, sampleIsUsable, titleCase, visibleHotspots } from './insight'
import type { AtlasIndex, Hotspot, Outline, TeamDoc } from './types'

const KINDS = ['trap', 'wall', 'camera', 'deployable'] as const
const DEFAULT_MIN_ROUNDS = '4'
const LIST_LIMIT = 60

type Load<T> = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; value: T }

export default function App() {
  const [index, setIndex] = useState<Load<AtlasIndex>>({ state: 'loading' })
  const [teamId, setTeamId] = useState<string | null>(null)
  const [team, setTeam] = useState<Load<TeamDoc> | null>(null)
  const [map, setMap] = useState<string | null>(null)
  const [outline, setOutline] = useState<Load<Outline> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [showPair, setShowPair] = useState(false)
  const [view, setView] = useState<'map' | 'brief'>('map')
  const [player, setPlayer] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [minRounds, setMinRounds] = useState(DEFAULT_MIN_ROUNDS)
  const [kinds, setKinds] = useState<Set<string>>(new Set(KINDS))

  useEffect(() => {
    loadIndex()
      .then((value) => {
        setIndex({ state: 'ready', value })
        const self = value.teams.find((t) => t.name === value.selfScout)
        setTeamId(self?.id ?? value.teams[0]?.id ?? null)
      })
      .catch((e: Error) => setIndex({ state: 'error', message: e.message }))
  }, [])

  // `live` drops answers that arrive after the user has already moved on.
  useEffect(() => {
    if (!teamId) return
    let live = true
    setTeam({ state: 'loading' })
    loadTeam(teamId)
      .then((value) => {
        if (!live) return
        setTeam({ state: 'ready', value })
        const best = Object.entries(value.maps).sort((a, b) => b[1].defenceRounds - a[1].defenceRounds)[0]
        setMap((m) => (m && value.maps[m] ? m : best?.[0] ?? null))
      })
      .catch((e: Error) => { if (live) setTeam({ state: 'error', message: e.message }) })
    return () => { live = false }
  }, [teamId, attempt])

  useEffect(() => {
    if (!map) return
    let live = true
    setOutline({ state: 'loading' })
    loadOutline(map)
      .then((value) => { if (live) setOutline({ state: 'ready', value }) })
      .catch((e: Error) => { if (live) setOutline({ state: 'error', message: e.message }) })
    return () => { live = false }
  }, [map, attempt])

  const clearFilters = useCallback(() => {
    setPlayer('')
    setFrom('')
    setTo('')
    setMinRounds(DEFAULT_MIN_ROUNDS)
    setKinds(new Set(KINDS))
  }, [])
  const deselect = () => { setSelected(null); setShowPair(false) }
  const chooseTeam = (id: string) => {
    if (id === teamId) return
    setTeamId(id)
    clearFilters()
    deselect()
  }
  const chooseMap = (m: string) => {
    setMap(m)
    setPlayer('')
    deselect()
  }
  const onTabKey = (e: KeyboardEvent, names: string[]) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step || !map) return
    e.preventDefault()
    const next = (names.indexOf(map) + step + names.length) % names.length
    chooseMap(names[next])
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus()
  }

  const matching = useMemo(() => {
    const teams = index.state === 'ready' ? index.value.teams : []
    const q = query.trim().toLowerCase()
    return teams.filter((t) => !q || t.name.toLowerCase().includes(q))
  }, [index, query])

  const teamDoc = team?.state === 'ready' && team.value.id === teamId ? team.value : null
  const rawMap = teamDoc && map ? teamDoc.maps[map] : null
  const players = useMemo(() => (rawMap ? playersForMap(rawMap) : []), [rawMap])
  const tm = useMemo(() => (rawMap ? filterTeamMap(rawMap, { player, from, to }) : null), [rawMap, player, from, to])
  const usable = !!tm && sampleIsUsable(tm)
  const setup = useMemo(() => (tm && usable ? mostRepeatedSetup(tm) : null), [tm, usable])
  const shift = useMemo(() => (tm && usable ? habitShift(tm) : null), [tm, usable])
  // A thin sample is shown in full (as faint dots) so nobody mistakes it for "no utility".
  const minimum = usable ? Math.max(1, Number(minRounds) || 1) : 1
  const spots = useMemo(() => (tm ? visibleHotspots(tm, { minRounds: minimum, kinds }) : []), [tm, minimum, kinds])
  const spot = spots.find((h) => h.id === selected) ?? null

  useEffect(() => {
    if (selected && tm && !spot) deselect() // the filters now hide it
  }, [selected, tm, spot])

  if (index.state === 'loading') return <div className="full">Loading scouting data…</div>
  if (index.state === 'error')
    return (
      <div className="full error" role="alert">
        <h1>Scouting data could not be loaded</h1>
        <p>{index.message}</p>
        <p>If you built it from the GRID starter repo, run the build again (see the README).</p>
        <button className="primary" onClick={() => window.location.reload()}>Try again</button>
      </div>
    )

  const habitTeam = index.value.demo ? index.value.teams.find((t) => t.name === 'Demo Tide') : undefined
  const openHabitExample = () => {
    if (!habitTeam) return
    setTeamId(habitTeam.id)
    setMap('quarry')
    setView('map')
    clearFilters()
    deselect()
    setQuery('')
  }

  const grid = outline?.state === 'ready' ? mapGrid(outline.value) : null
  const cellOf = (h: Hotspot) => (grid ? cellName(grid, h.x, h.y) : '')
  const place = (h: Hotspot) => (cellOf(h) ? ` from ${cellOf(h)}` : '')
  // Sentences that name a grid cell wait for the map, so they never show a half-finished version.
  const placed = outline?.state === 'ready' || outline?.state === 'error'
  const lead = view === 'brief' ? tm?.hotspots[0] : spots[0]
  const isSelf = !!teamDoc && teamDoc.name === index.value.selfScout
  const dated = !!(from || to)
  const reversed = !!from && !!to && from > to
  const changed = dated || !!player || minRounds !== DEFAULT_MIN_ROUNDS || kinds.size !== KINDS.length
  const mapNames = teamDoc
    ? Object.entries(teamDoc.maps).sort((a, b) => b[1].defenceRounds - a[1].defenceRounds).map(([m]) => m) : []
  const who = teamDoc ? (player ? `${player} (${teamDoc.name})` : teamDoc.name) : ''
  const pair = setup && showPair && setup.hotspotIds.every((id) => spots.some((h) => h.id === id)) ? setup.hotspotIds : []
  const setupSpots = setup && tm ? setup.hotspotIds.map((id) => tm.hotspots.find((h) => h.id === id)!) : []

  const focusSpot = (id: string) =>
    requestAnimationFrame(() => document.querySelector<SVGGElement>(`[data-spot="${CSS.escape(id)}"]`)?.focus())
  const select = (id: string) => { setSelected(id); setShowPair(false) }
  const focusFilters = () => document.querySelector<HTMLSelectElement>('#player')?.focus()
  const retry = () => {
    setAttempt((n) => n + 1)
    document.querySelector<HTMLElement>('main')?.focus()
  }
  const reveal = (list: Hotspot[]) => {
    const lowest = Math.min(...list.map((h) => h.rounds))
    if (minimum > lowest) setMinRounds(String(lowest))
    setKinds((current) => new Set([...current, ...list.map((h) => h.kind)]))
  }

  return (
    <>
      <div hidden={!index.value.demo} className="demo-bar">
        <span role="status">Demo data: synthetic teams and maps, not real matches.</span>
        {habitTeam && <button className="link" onClick={openHabitExample}>See a team that changed its habit</button>}
      </div>
      <div className="app">
        <nav className="side" aria-label="Team and map">
          <div className="brand"><span className="mark" aria-hidden>◆</span> Setup Atlas</div>
          <label className="search">
            <span>Team</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search teams" />
          </label>
          <ul className="teams">
            {matching.slice(0, LIST_LIMIT).map((t) => (
              <li key={t.id}>
                <button aria-current={t.id === teamId ? 'true' : undefined} className={t.id === teamId ? 'on' : ''} onClick={() => chooseTeam(t.id)}>
                  <span>{t.name}</span>
                  {t.name === index.value.selfScout && <em className="self">Self-scout</em>}
                </button>
              </li>
            ))}
            {matching.length === 0 && <li className="muted pad">{query ? `No team matches “${query}”.` : 'No teams in this build.'}</li>}
            {matching.length > LIST_LIMIT && <li className="muted pad small">Showing {LIST_LIMIT} of {matching.length}. Search to find more.</li>}
          </ul>
          <footer className="muted small">
            {index.value.build.series} series · rule: {MIN_DEFENCE_ROUNDS}+ defence rounds and {MIN_MAPS}+ games before a pattern is shown
          </footer>
        </nav>

        <main className="main" tabIndex={-1}>
          {team?.state === 'loading' && <div className="full">Loading team…</div>}
          {team?.state === 'error' && (
            <div className="full error" role="alert">{team.message}
              <button className="primary" onClick={retry}>Try again</button>
            </div>
          )}
          {teamDoc && (
            <>
              <header className="top">
                <div>
                  <p className="eyebrow">{isSelf ? 'Self-scout' : 'Opponent scout'} · Defensive sentinel utility</p>
                  <h1>{teamDoc.name}</h1>
                </div>
                <div className="maps" role="tablist" aria-label="Maps">
                  {mapNames.map((m) => {
                    const v = teamDoc.maps[m]
                    return (
                      <button key={m} role="tab" aria-selected={m === map} tabIndex={m === map ? 0 : -1} className={m === map ? 'on' : ''}
                              onKeyDown={(e) => onTabKey(e, mapNames)} onClick={() => chooseMap(m)}>
                        {titleCase(m)} <span className={sampleIsUsable(v) ? 'n' : 'n thin'}
                          title={`${v.defenceRounds} defence rounds in ${v.maps} games`}>{v.defenceRounds} rounds · {v.maps} {v.maps === 1 ? 'game' : 'games'}</span>
                      </button>
                    )
                  })}
                </div>
              </header>
              {tm && map && (
                <p className={`headline ${usable ? '' : 'warn'}`}>
                  {!placed ? 'Loading map…' : reversed ? 'The From date is after the To date, so no rounds match.' : headline(who, map, tm, lead, lead ? cellOf(lead) : '')}
                </p>
              )}
              <div className="actions">
                <button className="primary" aria-pressed={view === 'brief'} onClick={() => { setView(view === 'map' ? 'brief' : 'map'); deselect() }}>
                  {view === 'map' ? 'Open match brief' : 'Back to map'}
                </button>
                {setup && placed && view === 'map' && (
                  <button className="setup-card" aria-pressed={pair.length > 0} onClick={() => {
                    if (pair.length) return deselect()
                    reveal(setupSpots)
                    setSelected(null)
                    setShowPair(true)
                  }}>
                    Most repeated setup: {setupSpots.map((h) => `${h.abilityName} ${cellOf(h)}`.trim()).join(' + ')} in {setup.rounds}/{setup.defenceRounds} defence rounds
                  </button>
                )}
              </div>
              {shift && placed && (
                <p className="shift" role="note">
                  <b>Habit change.</b> {shift.up.spot.abilityName}{place(shift.up.spot)}: {shift.up.recent}/{shift.up.recentOf} rounds since {shift.since}, {shift.up.before}/{shift.up.beforeOf} before.
                  {shift.down && ` ${shift.down.spot.abilityName}${place(shift.down.spot)}: ${shift.down.recent}/${shift.down.recentOf}, was ${shift.down.before}/${shift.down.beforeOf}.`}{' '}
                  <button className="link no-print" onClick={() => { setFrom(shift.since); deselect(); focusFilters() }}>Use only recent games</button>
                </p>
              )}
              <div className="controls">
                <label>Player <select id="player" value={player} onChange={(e) => setPlayer(e.target.value)}>
                  <option value="">All</option>
                  {players.map((p) => <option key={p} value={p}>{p}</option>)}
                </select></label>
                <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
                {view === 'map' && (
                  <>
                    <label>Seen in at least
                      <input type="number" min={1} value={minRounds} disabled={!usable} onChange={(e) => setMinRounds(e.target.value)}
                             onBlur={() => setMinRounds(String(Math.max(1, Math.floor(Number(minRounds)) || 1)))} /> rounds</label>
                    <fieldset>
                      <legend className="sr">Utility type</legend>
                      {KINDS.map((k) => (
                        <label key={k} className="chip">
                          <input type="checkbox" checked={kinds.has(k)} onChange={() => {
                            const n = new Set(kinds); if (n.has(k)) n.delete(k); else n.add(k); setKinds(n)
                          }} /> <span className={`dot ${k}`} aria-hidden>{k[0].toUpperCase()}</span> {k}
                        </label>
                      ))}
                    </fieldset>
                  </>
                )}
                {changed && <button className="link" onClick={() => { clearFilters(); focusFilters() }}>Clear filters</button>}
              </div>
              {view === 'brief' && tm && map && placed && (
                <MatchBrief team={who} map={map} teamMap={tm} self={isSelf} demo={!!index.value.demo}
                            scope={dated ? `, ${from || 'start'} to ${to || 'latest'}` : ''} place={place}
                            onShow={(id) => {
                              setView('map')
                              reveal(tm.hotspots.filter((h) => h.id === id))
                              select(id)
                            }} />
              )}
              {view === 'map' && (
                <section className="stage" aria-label="Map">
                  {outline?.state === 'loading' && <div className="full">Drawing map…</div>}
                  {outline?.state === 'error' && (
                    <div className="full error" role="alert">{outline.message}
                      <button className="primary" onClick={retry}>Try again</button>
                    </div>
                  )}
                  {outline?.state === 'ready' && tm && (
                    <MapView outline={outline.value} teamMap={tm} hotspots={spots} selected={spot?.id ?? null} pair={pair} onSelect={select} />
                  )}
                  {tm && spots.length === 0 && <p className="empty"><span>No hotspot matches these filters.</span></p>}
                  <p className="legend muted small">
                    n/N = rounds with this placement / all defence rounds on this map. Solid ring: strong pattern. Dashed: emerging. Dotted: not enough evidence.
                    Cone: aim direction (inferred). Map drawn from {index.value.demo ? 'an invented layout' : 'recorded player positions'}, no game artwork.
                  </p>
                </section>
              )}
            </>
          )}
        </main>
        {spot && tm && view === 'map' && (
          <EvidencePanel spot={spot} cell={cellOf(spot)} teamMap={tm} filtered={dated || !!player}
                         onClose={() => { deselect(); focusSpot(spot.id) }} />
        )}
      </div>
      <footer className="legal">
        Setup Atlas isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
      </footer>
    </>
  )
}
