import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import registry from './registry.mjs'
import { alarms, chance, episodeWindow, isOn, linkRecord, replay, runs, scoreCondition, selloffs, shift, weekdays, withPercentiles } from './replay.mjs'
import { episodeView, replayBoard } from './views.mjs'

const fixture = name => JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'))
const every = Array.from({ length: 200 }, (_, i) => shift('2024-01-01', i))
const on = (...spans) => every.map(d => spans.some(([a, b]) => d >= a && d <= b))
const w = { runUp: '2024-03-01', start: '2024-03-31', acute: '2024-04-20', end: '2024-05-20' }

test('conditions are scored early, late, already on, missed or no data', () => {
  const score = (...spans) => scoreCondition(every, on(...spans), w)
  assert.deepEqual(score(['2024-04-10', '2024-04-30']), { result: 'early', first: '2024-04-10', lead: 10 })
  assert.deepEqual(score(['2024-04-20', '2024-04-30']), { result: 'late', first: '2024-04-20', lead: 0 })
  assert.equal(score(['2024-02-01', '2024-05-01']).result, 'already_on')
  assert.equal(score(['2024-02-01', '2024-03-05']).result, 'missed') // an old run that ended before the episode
  assert.equal(score(['2024-06-01', '2024-06-05']).result, 'missed')
  assert.equal(scoreCondition(every, every.map(() => null), w).result, 'no_data')
})

test('hold needs consecutive days, and missing data is never "on"', () => {
  assert.deepEqual(isOn(['watch', 'normal', 'watch', 'watch', 'stress', 'no_data', 'watch'], { hold: 3 }), [false, false, false, false, true, null, false])
  assert.deepEqual(isOn(['watch', 'stress'], { level: 'stress' }), [false, true])
})

test('runs join across short gaps only', () => {
  assert.equal(runs(every, on(['2024-01-05', '2024-01-06'], ['2024-01-12', '2024-01-13'])).length, 1)
  assert.equal(runs(every, on(['2024-01-05', '2024-01-06'], ['2024-01-20', '2024-01-21'])).length, 2)
})

test('chance is the share of random stretches in which a run begins', () => {
  const dates = every.slice(0, 101), length = { runUp: '2024-01-01', acute: '2024-01-11' }
  assert.equal(chance(dates, dates.map(() => false), length), 0)
  assert.equal(Number(chance(dates, on(['2024-02-10', '2024-02-10']).slice(0, 101), length).toFixed(3)), Number((10 / 91).toFixed(3)))
})

test('alarms: in an episode, followed by a fall, or false', () => {
  const lit = on(['2024-01-10', '2024-01-12'], ['2024-04-01', '2024-04-05'], ['2024-06-20', '2024-06-22'])
  const spx = { dates: every, vals: every.map(d => (d >= '2024-02-01' && d < '2024-03-01' ? 90 : 100)) }
  const list = alarms(every, { a: lit, b: every.map(() => false) }, ['a', 'b'], [{ id: 'e', ...w }], spx)
  assert.deepEqual(list.map(a => a.kind), ['other_stress', 'episode', 'false'])
})

test('links are compared with a random day, and a same-day response counts', () => {
  const cause = on(['2024-02-01', '2024-02-03'], ['2024-04-01', '2024-04-03'])
  const r = linkRecord(every, cause, on(['2024-02-01', '2024-02-10']), [0, 10])
  assert.deepEqual([r.causes, r.followed], [2, 1])
  assert.ok(r.usual > 0 && r.usual < 0.1)
})

test('selloffs run from the closing high to the low', () => {
  const spx = { dates: every.slice(0, 7), vals: [100, 110, 95, 90, 111, 109, 95] }
  assert.deepEqual(selloffs(spx, '2024-01-01').map(f => [f.peak, f.low, Math.round(f.drop)]), [['2024-01-02', '2024-01-04', -18], ['2024-01-05', '2024-01-07', -14]])
})

test('percentile settings change only percentile levels', () => {
  const r = withPercentiles(registry, [90, 97, 99.5])
  assert.equal(r.indicators.brent_level.thresholds.high.watch.percentile, 90)
  assert.equal(r.indicators.usdjpy_change_10d.thresholds.low.stress.percentile, 3)
  assert.deepEqual(r.indicators.vix_vix3m_ratio.thresholds, registry.indicators.vix_vix3m_ratio.thresholds)
  assert.equal(registry.indicators.brent_level.thresholds.high.watch.percentile, 85)
})

test('every episode window is in order, and an ongoing one is capped', () => {
  for (const e of Object.values(registry.episodes)) { const x = episodeWindow(e, '2026-12-27'); assert.ok(x.runUp < x.start && x.start <= x.acute && x.acute < x.end) }
  assert.equal(episodeWindow(registry.episodes.hormuz_closure, '2026-12-27').end, '2026-06-06')
})

test('a replay gives the same answer whether or not later data exists', () => {
  const full = fixture('august_2024'), cutoff = '2024-08-05'
  const known = Object.fromEntries(Object.entries(full).map(([id, h]) => {
    const n = h.dates.filter(d => shift(d, registry.series[id].expected_lag_days) <= cutoff).length
    return [id, { dates: h.dates.slice(0, n), vals: h.vals.slice(0, n) }]
  }))
  const dates = weekdays('2024-07-22', cutoff)
  assert.deepEqual(replay(registry, full, dates), replay(registry, known, dates))
})

test('the replay board and episode view ask the database only for values published by that date', async () => {
  const full = fixture('august_2024'), asked = []
  const db = { select: async () => [], rpc: async (_, a) => { asked.push(a.p_as_of); return a.p_series.filter(s => full[s]).map(series_id => ({ series_id, ...full[series_id] })) } }
  const board = await replayBoard({ registry, db, asOf: '2024-08-05' })
  assert.equal(board.states.fork.carry_unwind_origin.state, 'us_led')
  assert.ok(asked.every(d => d === '2024-08-05'))
  const view = await episodeView({ registry, db, id: 'yen_carry_2024', today: '2026-12-27' })
  assert.equal(view.dates.length, view.nodes.yen_carry_unwind.length)
  assert.equal(view.results.yen_carry_unwind.result, 'early')
  assert.ok((await episodeView({ registry, db, id: 'constructor', today: '2026-12-27' })).error)
})
