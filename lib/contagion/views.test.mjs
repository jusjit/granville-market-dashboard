import test from 'node:test'
import assert from 'node:assert/strict'
import registry from './registry.mjs'
import { boardView, linesView } from './views.mjs'

test('board view returns only the newest day, grouped by kind', async () => {
  const asked = []
  const db = { select: async path => {
    asked.push(path)
    if (path.startsWith('contagion_states?select=date')) return [{ date: '2026-12-24', computed_at: 'x' }]
    if (path.startsWith('contagion_states')) return [{ kind: 'node', subject_id: 'stagflation', state: 'watch', value: null, detail: { since: '2026-12-01' } }]
    return []
  } }
  const board = await boardView({ registry, db, today: '2026-12-27' })
  assert.equal(board.asOf, '2026-12-24')
  assert.ok(asked.some(p => p.includes('date=eq.2026-12-24')))
  assert.deepEqual(board.states.node.stagflation, { since: '2026-12-01', state: 'watch', value: null })
})

test('board view works before any state is stored', async () => {
  const board = await boardView({ registry, db: { select: async () => [] }, today: '2026-12-27' })
  assert.equal(board.asOf, null)
  assert.deepEqual(board.states.node, {})
})

test('chart lines cover indicators and raw series, with warm-up data trimmed off', async () => {
  let args
  const dates = Array.from({ length: 80 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))
  const db = { rpc: async (_, a) => { args = a; return a.p_series.map(series_id => ({ series_id, dates, vals: dates.map((_, i) => 100 + i) })) } }
  const { lines } = await linesView({ registry, db, ids: ['brent_change_60d', 'series:gld'], from: '2026-03-10' })
  assert.ok(args.p_from < '2024-01-01')
  assert.equal(lines.brent_change_60d.dates[0], '2026-03-10')
  assert.equal(lines.brent_change_60d.values.at(-1), 50.4202)
  assert.equal(lines['series:gld'].values.at(-1), 179)
})

test('chart lines refuse unknown ids', async () => {
  for (const ids of [[], ['nope'], ['series:nope'], ['constructor'], ['series:__proto__']]) {
    assert.ok((await linesView({ registry, db: { rpc: () => assert.fail() }, ids })).error, ids.join())
  }
})
