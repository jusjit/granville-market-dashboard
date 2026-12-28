import test from 'node:test'
import assert from 'node:assert/strict'
import registry from '../../lib/contagion/registry.mjs'
import { conditionLines, episodes, eventText, linkText, mapGraph, mapLayout, MIN_BOX, niceTicks, overlap, readableLayout, scenarioEvents, stalledLinks, withUnits } from './contagion.js'

const overlaps = ({ nodes, nodeWidth, nodeHeight }) => nodes.some((a, i) => nodes.slice(i + 1).some(b => Math.abs(a.x - b.x) < nodeWidth && Math.abs(a.y - b.y) < nodeHeight))

test('map: every scenario fits a phone and a desktop, and the combined map only scrolls sideways', () => {
  for (const id of ['all', ...Object.keys(registry.scenarios)]) for (const width of [320, 700]) {
    const graph = mapGraph(registry, id), layout = readableLayout(graph, width)
    if (id !== 'all') assert.equal(layout.width, width)
    assert.equal(layout.nodes.length, graph.nodes.length)
    assert.ok(!overlaps(layout), `${id} at ${width}`)
    assert.ok(layout.nodeWidth >= MIN_BOX, `${id} at ${width}: boxes are ${layout.nodeWidth}px`)
    for (const n of layout.nodes) assert.ok(n.x - layout.nodeWidth / 2 >= -0.5 && n.x + layout.nodeWidth / 2 <= layout.width + 0.5)
    for (const e of layout.edges) assert.ok((id === 'all' || !e.reversed) && !e.d.includes('NaN')) // only the combined map can hold a loop
  }
})

test('map: two scenarios that form a loop together still draw', () => {
  const edges = [['a', 'b'], ['b', 'c'], ['c', 'a']].map(([from, to]) => ({ from, to, key: `${from}>${to}` }))
  const layout = mapLayout({ nodes: ['a', 'b', 'c'], edges }, 300)
  assert.equal(layout.edges.length, 3)
  assert.equal(layout.edges.filter(e => e.reversed).length, 1)
})

test('wording covers every condition in the config', () => {
  const all = [...Object.values(registry.forks).flatMap(f => f.branches.map(b => b.when)), ...Object.values(registry.scenarios).flatMap(s => [...s.falsifiers.map(f => f.when), ...s.chain.edges.map(e => e.confirms_if)])].filter(Boolean)
  for (const c of all) for (const line of conditionLines(c, registry)) assert.doesNotMatch(line, /undefined|NaN|_/)
  assert.deepEqual(conditionLines({ indicator: 'usdjpy_change_10d', op: 'lte', value: -1.5 }, registry), ['USD/JPY, 10-session change at or below −1.5%'])
  assert.equal(withUnits(-3.5, '$/bbl'), '−$3.5/bbl')
  assert.equal(withUnits(12, '$bn'), '$12bn')
})

test('changes and stalled links read from stored states', () => {
  const s = registry.scenarios.oil_shock_inflation
  const events = [
    { kind: 'node', subject_id: 'oil_supply_shock', from_state: 'watch', to_state: 'stress' },
    { kind: 'node', subject_id: 'yen_carry_unwind', from_state: 'normal', to_state: 'watch' },
    { kind: 'edge', subject_id: 'oil_shock_inflation/oil_supply_shock>refined_products_squeeze', from_state: 'waiting', to_state: 'active' },
    { kind: 'scenario', subject_id: 'oil_shock_inflation/falsifier_1', from_state: 'not_met', to_state: 'met' },
    { kind: 'scenario', subject_id: 'growth_scare_carry_unwind', from_state: 'not_started', to_state: 'labor_weakening' },
    { kind: 'fork', subject_id: 'oil_rates_driver', from_state: 'none', to_state: 'inflation_led' },
  ]
  assert.deepEqual(scenarioEvents(events, s).map(e => events.indexOf(e)), [0, 2, 3, 5])
  assert.deepEqual(events.map(e => eventText(e, registry)).slice(0, 3), [
    'Oil supply shock: Watch → Stress', 'Yen carry unwind: Normal → Watch', 'Link Oil supply shock → Diesel squeeze: Waiting → Active'])
  assert.match(eventText(events[3], registry), /^Evidence against now met: Brent falls/)
  assert.equal(eventText(events[5], registry), 'Oil vs US 10Y: No clear reading → Inflation-led')

  const states = { node: { refined_products_squeeze: { state: 'watch' }, fed_hikes_priced: { state: 'watch' } }, scenario: { oil_shock_inflation: { unlinked: ['fed_hikes_priced'] } }, edge: {
    'oil_shock_inflation/refined_products_squeeze>inflation_expectations_rising': { state: 'overdue', waited: 305 }, 'oil_shock_inflation/fed_hikes_priced>long_end_selloff': { state: 'overdue', waited: 204 } } }
  const [only, ...rest] = stalledLinks(s, states)
  assert.equal(rest.length, 0)
  const names = Object.fromEntries(Object.values(registry.nodes).map(n => [n.id, n.name]))
  assert.equal(linkText(only.link, only.edge, names), 'Diesel squeeze has been elevated for 305 days, past the usual 60, and Inflation expectations rising has not responded.')
})

test('episodes appear once each and an ongoing one ends today', () => {
  const list = episodes(registry, '2026-12-27')
  assert.equal(new Set(list.map(e => e.name)).size, list.length)
  assert.equal(list.find(e => e.ongoing).end, '2026-12-27')
})

test('axis ticks are round and always cover the data', () => {
  assert.deepEqual(niceTicks(61, 138), [60, 80, 100, 120, 140])
  assert.deepEqual(niceTicks(-0.42, 0.31), [-0.6, -0.4, -0.2, 0, 0.2, 0.4])
  for (const [lo, hi] of [[0, 0], [5, 5], [-3, -3], [0.0001, 0.00013], [1e6, 7e6]]) {
    const t = niceTicks(lo, hi)
    assert.ok(t[0] <= lo && t.at(-1) >= hi && t.length > 1 && t.length < 8, `${lo} ${hi}: ${t}`)
  }
})

test('overlap separates shared conditions from a scenario\'s own', () => {
  const s = (id, nodes) => ({ id, status: 'watching', chain: { nodes } }), on = { state: 'watch' }
  const reg = { scenarios: { a: s('a', ['x', 'y']), b: s('b', ['y', 'z']), c: s('c', ['y']) } }
  const o = overlap(reg, { node: { x: on, y: on, z: { state: 'normal' } }, scenario: { 'a/stage': { state: 'sustained' }, 'b/stage': { state: 'building' }, 'c/stage': { state: 'none' } } })
  assert.deepEqual([o.raised, o.conditions, o.shared], [['a', 'b'], 2, ['y']])
  assert.deepEqual(o.byScenario.a, { own: ['x'], shared: [{ node: 'y', with: ['b'] }] })
  assert.deepEqual(o.byScenario.b.own, [])
})
