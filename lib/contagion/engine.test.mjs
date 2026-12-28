import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { buildLine, createEngine, quantile } from './engine.mjs'
import { changes, runStates, stateRows } from './states.mjs'
import registry from './registry.mjs'

// Fixtures hold US Treasury, New York Fed, BLS, Japan MoF and ECB data only; licensed series stay out of the repo.
const fixture = name => JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'))
const day = n => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString().slice(0, 10)
const daily = vals => ({ dates: vals.map((_, i) => day(i)), vals })
const line = (transform, history, extra = {}) => buildLine({ inputs: Object.keys(history).map(series => ({ series })), transform, ...extra }, history).map(p => p.value)

// A small made-up config: a drives node_a, b drives node_b, and a link joins them.
const ladder = { high: { watch: { value: 10 }, stress: { value: 20 }, break: { value: 30 } } }
const series = (id, lag = 0, stale = 5) => ({ id, expected_lag_days: lag, stale_after_days: stale })
const small = (over = {}) => ({
  series: { a: series('a'), b: series('b') },
  indicators: { a: { id: 'a', inputs: [{ series: 'a' }], transform: { type: 'level' }, thresholds: ladder }, b: { id: 'b', inputs: [{ series: 'b' }], transform: { type: 'level' }, thresholds: ladder } },
  nodes: {
    node_a: { id: 'node_a', rule: { type: 'worst_of_key' }, indicators: [{ id: 'a', role: 'key', side: 'high' }] },
    node_b: { id: 'node_b', rule: { type: 'worst_of_key' }, indicators: [{ id: 'b', role: 'key', side: 'high' }] },
  },
  forks: {}, scenarios: { s: { id: 's', status: 'active', falsifiers: [{ text: 'watched by hand' }], chain: { nodes: ['node_a', 'node_b'], edges: [{ from: 'node_a', to: 'node_b', lag_days: [0, 5] }] } } },
  ...over,
})
const link = (a, b, at, reg = small()) => createEngine(reg, { a: daily(a), b: daily(b) }).evaluate(day(at)).scenarios.s.links[0]
const fill = (n, v) => Array(n).fill(v)

test('transforms', () => {
  assert.deepEqual(line({ type: 'change', periods: 2, as: 'difference' }, { x: daily([1, 2, 4, 8]) }), [3, 6])
  assert.deepEqual(line({ type: 'change', periods: 1, as: 'percent' }, { x: daily([100, 150, 0, 5]) }), [50, -100])
  assert.deepEqual(line({ type: 'percentile', periods: 5 }, { x: daily([1, 2, 3, 4, 5, 0]) }), [100, 20])
  assert.ok(Math.abs(line({ type: 'zscore', periods: 5 }, { x: daily([1, 2, 3, 4, 5]) })[0] - 1.2649) < 1e-4)
  assert.equal(quantile([1, 2, 3, 4], 50), 2.5)
})

test('combined series use only days both have', () => {
  const history = { x: { dates: [day(0), day(1), day(3)], vals: [5, 6, 8] }, y: { dates: [day(0), day(2), day(3)], vals: [1, 1, 2] } }
  assert.deepEqual(line({ type: 'level' }, history, { combine: 'ratio' }), [5, 4])
  const inputs = [{ series: 'x', scale: 100 }, { series: 'y', scale: -100 }]
  assert.deepEqual(buildLine({ inputs, combine: 'spread', transform: { type: 'level' } }, history), [{ date: day(0), value: 400 }, { date: day(3), value: 600 }])
})

test('rolling correlation uses daily changes', () => {
  const up = [1, 2, 4, 5, 9, 9, 12]
  const corr = y => line({ type: 'rolling', periods: 6 }, { x: daily(up), y: daily(y) }, { combine: 'change_correlation' })[0]
  assert.ok(Math.abs(corr(up.map(v => 3 * v + 1)) - 1) < 1e-9)
  assert.ok(Math.abs(corr(up.map(v => -v)) + 1) < 1e-9)
})

test('Sahm gap goes blank when a month is missing instead of bridging it', () => {
  const months = Array.from({ length: 20 }, (_, i) => new Date(Date.UTC(2024, i, 1)).toISOString().slice(0, 10))
  const vals = months.map((_, i) => (i < 17 ? 4 : 5))
  const gap = skip => buildLine({ inputs: [{ series: 'u' }], transform: { type: 'sahm_gap' } }, { u: { dates: months.filter((_, i) => i !== skip), vals: vals.filter((_, i) => i !== skip) } })
  assert.equal(gap().at(-1).value, 1)
  assert.notEqual(gap(18).at(-1).date, months[19])
})

test('node rules: worst key reading, or the level that enough keys have reached', () => {
  const state = (rule, a, b) => {
    const reg = small()
    reg.nodes.node_a = { id: 'node_a', rule, indicators: ['a', 'b'].map(id => ({ id, role: 'key', side: 'high' })) }
    return createEngine(reg, { a: daily([a]), b: b === null ? { dates: [], vals: [] } : daily([b]) }).evaluate(day(0)).nodes.node_a
  }
  assert.equal(state({ type: 'worst_of_key' }, 25, 5).state, 'stress')
  assert.equal(state({ type: 'at_least', count: 2 }, 35, 12).state, 'watch')
  assert.equal(state({ type: 'at_least', count: 2 }, 35, 5).state, 'normal')
  assert.equal(state({ type: 'at_least', count: 2 }, 35, null).state, 'no_data')
  assert.deepEqual(state({ type: 'worst_of_key' }, 25, null).missing, ['b'])
})

test('stale and too-short data give no state', () => {
  const at = n => createEngine(small(), { a: daily([15]), b: daily([15]) }).evaluate(day(n)).nodes.node_a.state
  assert.equal(at(5), 'watch')
  assert.equal(at(6), 'no_data')
  const reg = small()
  reg.indicators.a = { ...reg.indicators.a, history: { lookback_years: 10, min_years: 3 }, thresholds: { high: { watch: { percentile: 85 }, stress: { percentile: 95 }, break: { percentile: 99 } } } }
  assert.equal(createEngine(reg, { a: daily([1, 2, 3]), b: daily([1]) }).evaluate(day(2)).indicators.a.sides.high, 'short_history')
})

test('links: inactive, waiting, overdue, active and which side moved first', () => {
  assert.equal(link(fill(10, 1), fill(10, 1), 9).state, 'inactive')
  assert.equal(link([1, 1, ...fill(10, 15)], fill(12, 1), 4).state, 'waiting')
  assert.equal(link([1, 1, ...fill(10, 15)], fill(12, 1), 8).state, 'overdue')
  const active = link([1, 1, 15, 15, 15], [1, 1, 1, 15, 15], 4)
  assert.deepEqual([active.state, active.upstreamSince, active.downstreamFirst], ['active', day(2), false])
  assert.equal(link([1, 1, 1, 15, 15], [1, 15, 15, 15, 15], 4).downstreamFirst, true)
})

test('a downstream reading moving unusually fast toward stress makes a link active', () => {
  const calm = Array.from({ length: 100 }, (_, i) => 1 + (i % 2) * 0.1)
  assert.equal(link([...calm, ...fill(4, 15)], [...calm, 3, 5, 7, 9], 103).state, 'active')
  assert.equal(link([...calm, ...fill(4, 15)], [...calm, 1, 1.1, 1, 1.1], 103).state, 'waiting')
})

test('confirms_if marks a link confirmed', () => {
  const reg = small()
  reg.scenarios.s.chain.edges[0].confirms_if = { indicator: 'b', op: 'gte', value: 18 }
  assert.equal(link([15, 15], [15, 15], 1, reg).state, 'active')
  assert.equal(link([15, 15], [15, 19], 1, reg).state, 'confirmed')
})

test('forks need exactly one branch, and missing data is not a no', () => {
  const branch = (id, op, value) => ({ id, when: { all: [{ indicator: 'a', op, value }] } })
  const read = (branches, a) => createEngine(small({ forks: { f: { id: 'f', shows: ['a'], branches } } }), { a: a === null ? { dates: [], vals: [] } : daily([a]), b: daily([1]) }).evaluate(day(0)).forks.f.state
  const two = [branch('up', 'gt', 5), branch('down', 'lt', -5)]
  assert.equal(read(two, 9), 'up')
  assert.equal(read(two, 0), 'none')
  assert.equal(read([branch('up', 'gt', 5), branch('way_up', 'gt', 8)], 9), 'unclear')
  assert.equal(read(two, null), 'no_data')
})

test('scenario progress counts conditions and names the furthest one a live link reaches', () => {
  const s = (a, b) => createEngine(small(), { a: daily(a), b: daily(b) }).evaluate(day(2)).scenarios.s
  const both = s([15, 15, 15], [1, 15, 15])
  assert.deepEqual([both.state, both.atWatch, both.total], ['node_b', 2, 2])
  const alone = s([1, 1, 1], [1, 15, 15])
  assert.deepEqual([alone.state, alone.unlinked], ['not_started', ['node_b']])
  assert.equal(both.falsifiers[0].state, 'manual')
})

test('August 2024: US-led carry unwind', () => {
  const r = createEngine(registry, fixture('august_2024')).evaluate('2024-08-05')
  assert.ok(r.indicators.usdjpy_change_10d.value < -8)
  assert.ok(['stress', 'break'].includes(r.nodes.yen_carry_unwind.state))
  assert.equal(r.nodes.fed_cuts_priced.state, 'break')
  assert.notEqual(r.nodes.us_yields_falling.state, 'normal')
  assert.equal(r.nodes.labor_weakening.state, 'watch') // the usual lag puts the July jobs report a few days after its real 2 August release
  assert.equal(r.forks.carry_unwind_origin.state, 'us_led')
  assert.equal(r.nodes.equity_vol_shock.state, 'no_data') // VIX is not in the fixture
  assert.equal(createEngine(registry, fixture('august_2024')).evaluate('2024-06-14').nodes.yen_carry_unwind.state, 'normal')
})

test('March 2020: US yields collapse and the yen jumps', () => {
  const r = createEngine(registry, fixture('march_2020')).evaluate('2020-03-10')
  assert.equal(r.nodes.us_yields_falling.state, 'break')
  assert.equal(r.forks.carry_unwind_origin.state, 'us_led')
  assert.equal(r.nodes.labor_weakening.state, 'normal') // February jobs data had not turned yet
})

test('no lookahead: later data never changes an earlier reading', () => {
  for (const [name, dates] of [['august_2024', ['2024-07-12', '2024-08-05']], ['march_2020', ['2020-02-28', '2020-03-16']]]) {
    const all = fixture(name)
    for (const date of dates) {
      const published = Object.fromEntries(Object.entries(all).map(([id, h]) => {
        const lag = registry.series[id].expected_lag_days * 86400000
        const n = h.dates.filter(d => Date.parse(d) + lag <= Date.parse(date)).length
        return [id, { dates: h.dates.slice(0, n), vals: h.vals.slice(0, n) }]
      }))
      assert.deepEqual(createEngine(registry, all).evaluate(date), createEngine(registry, published).evaluate(date))
    }
  }
})

test('publication lag hides a value until it was out', () => {
  const reg = small({ series: { a: series('a', 3, 9), b: series('b') } })
  const history = { a: daily([1, 15]), b: daily([1]) }
  assert.equal(createEngine(reg, history).evaluate(day(3)).nodes.node_a.state, 'normal')
  assert.equal(createEngine(reg, history).evaluate(day(4)).nodes.node_a.state, 'watch')
  assert.equal(createEngine(reg, history, { known: day(2) }).evaluate(day(2)).nodes.node_a.state, 'watch')
})

test('only real changes are logged, and a new item is not a change', () => {
  const row = (kind, subject_id, state) => ({ kind, subject_id, state, date: day(0), detail: {} })
  const before = [row('node', 'x', 'normal'), row('node', 'y', 'watch'), row('indicator', 'i', 'normal')]
  const now = [row('node', 'x', 'watch'), row('node', 'y', 'watch'), row('node', 'new', 'stress'), row('indicator', 'i', 'break')]
  assert.deepEqual(changes(before, now).map(e => [e.subject_id, e.from_state, e.to_state]), [['x', 'normal', 'watch']])
})

test('a rerun with nothing new stores the same states and logs no events', async () => {
  const history = fixture('august_2024')
  const store = { contagion_states: [], contagion_events: [] }
  const db = {
    rpc: async (_, { p_series }) => p_series.filter(s => history[s]).map(s => ({ series_id: s, ...history[s] })),
    select: async path => (path.includes('select=date') ? store.contagion_states.slice(0, 1) : store.contagion_states),
    insert: async (t, rows) => { store[t].push(...rows) },
    upsert: async (t, rows) => { store[t] = rows },
  }
  const today = '2024-08-06'
  await runStates({ registry, db, today })
  assert.ok(store.contagion_states.length > 80)
  assert.equal((await runStates({ registry, db, today })).events.length, 0)
  store.contagion_states.find(r => r.subject_id === 'yen_carry_unwind').state = 'normal'
  assert.deepEqual((await runStates({ registry, db, today })).events.map(e => e.subject_id), ['yen_carry_unwind'])
})

test('stored rows never carry a score or probability', () => {
  const rows = stateRows(createEngine(registry, fixture('august_2024')).evaluate('2024-08-06'))
  assert.equal(new Set(rows.map(r => `${r.kind}|${r.subject_id}`)).size, rows.length)
  assert.doesNotMatch(JSON.stringify(rows), /score|probab|bullish|bearish/i)
})

test('a scenario builds at half its conditions and is sustained after five weekdays', () => {
  // 1 January 2026 is a Thursday, so days 2 and 3 are a weekend.
  const stage = (a, at) => createEngine(small(), { a: daily(a), b: daily(fill(12, 1)) }).evaluate(day(at)).scenarios.s.stage
  assert.deepEqual(stage(fill(12, 1), 6), { state: 'none' })
  assert.deepEqual(stage(fill(12, 15), 5), { state: 'building', since: day(0), days: 4 })
  assert.deepEqual(stage(fill(12, 15), 6), { state: 'sustained', since: day(0), days: 5 })
  assert.deepEqual(stage([15, 15, 15, 15, 15, 1, 15, 15], 7), { state: 'building', since: day(6), days: 2 }) // a dip restarts the count
  const rows = stateRows(createEngine(small(), { a: daily(fill(12, 15)), b: daily(fill(12, 1)) }).evaluate(day(6)))
  assert.equal(rows.find(r => r.subject_id === 's/stage').state, 'sustained')
})

test('a trigger gates the stage, counts for a set number of weekdays, and can lower the bar', () => {
  // Condition a stays on; b is the trigger and is met only on days 4 and 5 (Monday and Tuesday).
  const b = [1, 1, 1, 1, 15, 15, 1, 1, 1, 1, 1, 1, 1, 1], a = fill(14, 15)
  const run = (trigger, at, hist = { a: daily(a), b: daily(b) }) => {
    const reg = small()
    reg.scenarios.s.trigger = trigger
    return createEngine(reg, hist).evaluate(day(at)).scenarios.s
  }
  const t = { when: { indicator: 'b', side: 'high', at_least: 'watch' }, within_weekdays: 3 }
  assert.deepEqual([run(t, 1).stage.state, run(t, 1).trigger], ['none', { state: 'not_met', last: null }])
  assert.deepEqual(run(t, 7).trigger, { state: 'met', last: day(5) })
  assert.deepEqual(run(t, 7).stage, { state: 'building', since: day(4), days: 4 })
  assert.equal(run(t, 8).trigger.state, 'not_met')
  assert.equal(run({ ...t, needs: 2 }, 7).stage.state, 'none')
  assert.equal(run({ ...t, needs: 2 }, 5).stage.state, 'building')
  assert.equal(run(t, 7, { a: daily(a), b: { dates: [], vals: [] } }).trigger.state, 'no_data')
})

test('value compared with the average before it', () => {
  assert.deepEqual(line({ type: 'vs_average', periods: 2 }, { x: daily([1, 3, 4, 7]) }), [2, 2])
})

test('a trigger with same_dates compares indicators on the same day when one is published late', () => {
  // b arrives three days late. a is high only on days 0 to 2 and b only on days 3 onward, so they never overlap.
  const reg = small({ series: { a: series('a'), b: series('b', 3, 9) } }), h = { a: daily([15, 15, 15, 1, 1, 1, 1, 1, 1]), b: daily([1, 1, 1, 15, 15, 15, 15, 15, 15]) }
  const high = i => ({ indicator: i, side: 'high', at_least: 'watch' }), low = { indicator: 'a', op: 'lt', value: 10 }
  const run = (when, at, same_dates) => { reg.scenarios.s.trigger = { when, within_weekdays: 1, same_dates }; return createEngine(reg, h).evaluate(day(at)).scenarios.s.trigger.state }
  const fallen = { all: [low, { indicator: 'b', op: 'lt', value: 10 }] }
  assert.equal(run(fallen, 5, false), 'met') // today's a against b from three days ago
  assert.equal(run(fallen, 5, true), 'not_met') // on day 2, a was still high
  assert.equal(run({ all: [low, high('b')] }, 6, true), 'met')
  reg.series.a.stale_after_days = 1 // a itself is up to date, so reading it three days back is not stale
  assert.equal(run({ all: [low, high('b')] }, 6, true), 'met')
})

test('an event trigger counts from its date, and a slow scenario takes longer to be sustained', () => {
  const reg = small(), run = at => createEngine(reg, { a: daily(fill(20, 15)), b: daily(fill(20, 1)) }).evaluate(day(at)).scenarios.s
  Object.assign(reg.scenarios.s, { trigger: { event: { name: 'e', start: day(4), end: day(14) } }, sustained_after_weekdays: 7 })
  assert.deepEqual([run(1).trigger.state, run(1).stage.state], ['not_met', 'none'])
  assert.deepEqual(run(11).stage, { state: 'building', since: day(4), days: 6 })
  assert.equal(run(12).stage.state, 'sustained')
  assert.equal(run(15).stage.state, 'none')
})
