// Scores the engine on every weekday since 2013 and writes docs/contagion/replay-results.json.
// Rules: docs/contagion/REPLAY_RULES.md. Takes about two minutes. Reads the database, stores nothing in it.
import fs from 'node:fs'
import { createDb, nyToday } from '../lib/contagion/ingest.mjs'
import registry from '../lib/contagion/registry.mjs'
import { alarms, chance, episodeWindow, isOn, linkRecord, onBeforeWorst, replay, REPLAY_START, runs, scoreCondition, selloffs, shift, weekdays, withPercentiles } from '../lib/contagion/replay.mjs'
import { seriesUsed } from '../lib/contagion/states.mjs'

const env = { ...process.env }
for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] ??= m[2].trim()
}
const db = createDb({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY })
const history = {}, ids = [...seriesUsed(registry), 'spx'], today = nyToday()
for (let i = 0; i < ids.length; i += 10) for (const r of await db.rpc('contagion_history', { p_series: ids.slice(i, i + 10), p_from: '2010-01-01' })) history[r.series_id] = { dates: r.dates, vals: r.vals }

const dates = weekdays(REPLAY_START, today), years = dates.length / 261
const episodes = Object.values(registry.episodes), windows = episodes.map(e => ({ id: e.id, ...episodeWindow(e, today) }))
const round = (v, d = 3) => (v == null ? null : Number(v.toFixed(d)))

const live = registry.indicators.brent_level.thresholds.high.watch.percentile // must be one of the settings below
const base = { 80: [80, 92, 98], 85: [85, 95, 99], 90: [90, 97, 99.5], 95: [95, 98, 99.7] }
const tracks = Object.fromEntries(Object.entries(base).map(([k, p]) => [k, replay(withPercentiles(registry, p), history, dates)]))
const settings = [
  ...['80', '85', '90', '95'].flatMap(p => [1, 3].map(hold => ({ id: `p${p}_hold${hold}`, track: p, hold, level: 'watch' }))),
  ...[1, 3].map(hold => ({ id: `stress_hold${hold}`, track: String(live), hold, level: 'stress' })),
]

const close = d => history.spx.vals[history.spx.dates.findLastIndex(x => x <= d)]
const change = (a, b) => (close(b) / close(a) - 1) * 100
const falls = selloffs(history.spx, REPLAY_START)
const median = l => (l.length ? [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) / 2)] : null)

function score({ track, hold, level }) {
  const on = Object.fromEntries(Object.entries(tracks[track].nodes).map(([id, s]) => [id, isOn(s, { hold, level })]))
  const conditions = windows.flatMap((w, i) => episodes[i].expected.map(node => {
    const r = scoreCondition(dates, on[node], w)
    return { episode: w.id, node, ...r, strict: onBeforeWorst(dates, on[node], w, r), chance: round(chance(dates, on[node], w)) }
  }))
  const count = r => conditions.filter(c => c.result === r).length
  const scored = conditions.filter(c => ['early', 'late', 'missed'].includes(c.result))
  const nodes = Object.fromEntries(Object.entries(on).map(([id, o]) => {
    const usable = o.filter(x => x !== null).length, list = runs(dates, o)
    return [id, { usableDays: usable, shareOn: round(o.filter(Boolean).length / usable), runs: list.length, runsPerYear: round(list.length / (usable / 261), 1), oneDay: list.filter(r => r.start === r.end).length }]
  }))
  const scenarios = Object.fromEntries(Object.values(registry.scenarios).map(s => [s.id, alarms(dates, on, s.chain.nodes, windows, history.spx, { triggers: tracks[track].triggers[s.id], needs: s.trigger?.needs }).map(a => ({ ...a, drop: round(a.drop, 1), before: round(change(shift(a.start, -60), a.start), 1) }))]))
  const flagged = falls.map(f => ({ ...f, drop: round(f.drop, 1), alarms: Object.entries(scenarios).flatMap(([id, l]) => l.filter(a => a.end >= f.peak && a.start <= f.low).map(a => ({ scenario: id, start: a.start, alreadyDown: round(change(f.peak, a.start < f.peak ? f.peak : a.start), 1) }))) }))
  return { on, conditions, nodes, scenarios, falls: flagged, summary: { early: count('early'), strict: conditions.filter(c => c.strict).length, medianLead: median(conditions.filter(c => c.result === 'early').map(c => c.lead)), shareOn: round(Object.values(nodes).reduce((s, n) => s + n.shareOn, 0) / Object.keys(nodes).length), oneDay: Object.values(nodes).reduce((s, n) => s + n.oneDay, 0), today: Object.keys(on).filter(n => on[n].at(-1)), late: count('late'), missed: count('missed'), already_on: count('already_on'), no_data: count('no_data'), scored: scored.length, earlyByChance: round(scored.reduce((s, c) => s + (c.chance ?? 0), 0), 1) } }
}

const results = {}
for (const s of settings) {
  const { on, ...r } = score(s)
  results[s.id] = { ...s, ...r }
  if (s.id === `p${live}_hold1`) results.current = on
}
const on = results.current
delete results.current
const names = { ...registry.nodes }
const links = Object.values(registry.scenarios).flatMap(s => s.chain.edges.map(e => ({ scenario: s.id, from: e.from, to: e.to, lag: e.lag_days, ...linkRecord(dates, on[e.from], on[e.to], e.lag_days) }))).map(l => ({ ...l, usual: round(l.usual) }))

const w = i => dates.map((d, k) => [d, k]).filter(([d]) => d >= windows[i].runUp && d <= windows[i].end)
const forks = Object.entries(tracks[live].forks).map(([id, states]) => ({
  id, days: Object.fromEntries([...new Set(states)].map(s => [s, states.filter(x => x === s).length])),
  episodes: Object.fromEntries(episodes.map((e, i) => {
    const seen = {}
    for (const [d, k] of w(i)) if (!['none', 'no_data', 'unclear'].includes(states[k])) { seen[states[k]] ??= { first: d, days: 0 }; seen[states[k]].days++ }
    return [e.id, seen]
  })),
}))
const extra = Object.fromEntries(episodes.map((e, i) => [e.id, Object.keys(on).filter(n => !e.expected.includes(n)).map(n => ({ node: n, ...scoreCondition(dates, on[n], windows[i]) })).filter(x => ['early', 'late'].includes(x.result))]))
const edgeFirst = Object.fromEntries(episodes.map((e, i) => [e.id, Object.fromEntries(Object.entries(tracks[live].edges).map(([id, st]) => [id, w(i).find(([, k]) => ['active', 'confirmed'].includes(st[k]))?.[0] ?? null]).filter(([, d]) => d))]))

const out = { computed: today, from: REPLAY_START, to: dates.at(-1), years: round(years, 1), windows, results, links, forks, extra, edgeFirst }
fs.writeFileSync(new URL('../docs/contagion/replay-results.json', import.meta.url), JSON.stringify(out, null, 1) + '\n')

console.log(`${dates.length} weekdays, ${out.years} years\n`)
for (const [id, r] of Object.entries(results)) {
  const a = Object.entries(r.scenarios).map(([s, l]) => `${s.slice(0, 6)} ${l.length} alarms (${['episode', 'other_stress', 'false'].map(k => l.filter(x => x.kind === k).length).join('/')})`).join('; ')
  console.log(id.padEnd(13), JSON.stringify(r.summary), a)
}
const cur = results[`p${live}_hold1`]
console.log('\nFALLS'); for (const id of ['p85_hold1', 'p90_hold1']) for (const f of results[id].falls) console.log(id, f.peak, f.low, f.drop, JSON.stringify(f.alarms))
console.log('\nCONDITIONS')
for (const c of cur.conditions) console.log(c.episode.padEnd(24), names[c.node].name.padEnd(36), c.result.padEnd(11), c.first ?? '', c.lead ?? '', 'chance', c.chance)
console.log('\nNODES'); for (const [id, n] of Object.entries(cur.nodes)) console.log(id.padEnd(32), JSON.stringify(n))
console.log('\nALARMS'); for (const [s, l] of Object.entries(cur.scenarios)) for (const a of l) console.log(s.slice(0, 10), a.start, a.end, a.kind, a.episode ?? '', a.drop, 'before', a.before)
console.log('\nLINKS'); for (const l of links) console.log(`${l.from} > ${l.to}`.padEnd(62), `${l.followed}/${l.causes}`, 'usual', l.usual)
console.log('\nFORKS'); for (const f of forks) console.log(f.id, JSON.stringify(f.days), JSON.stringify(f.episodes))
console.log('\nEXTRA'); for (const [e, l] of Object.entries(extra)) console.log(e, l.map(x => `${x.node}:${x.result}`).join(' '))
