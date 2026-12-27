import test from 'node:test'
import assert from 'node:assert/strict'
import registry from '../../lib/contagion/registry.mjs'
import { boardConditions, buildSynthesisContext } from './synthesis.js'

const board = asOf => ({ asOf, today: '2026-12-27', registry, states: {
  indicator: { diesel_crack: { value: 49.2 } }, scenario: {}, edge: {},
  node: { refined_products_squeeze: { state: 'watch', since: '2026-02-25', drivers: ['diesel_crack'] }, stagflation: { state: 'normal', drivers: [] }, ai_refinancing_stress: { state: 'no_data', drivers: [] } },
  fork: { fed_path: { state: 'hikes' }, sell_america: { state: 'none' } },
} })

test('synthesis receives elevated conditions with their readings, and only clear forks', () => {
  const c = boardConditions(board('2026-12-24'))
  assert.deepEqual(c.elevated, [{ name: 'Diesel squeeze', state: 'watch', since: '2026-02-25', readings: ['Diesel margin over Brent $49.2/bbl'] }])
  assert.deepEqual(c.normal, ['Stagflation'])
  assert.deepEqual(c.forks, [{ title: 'US 2Y vs fed funds', label: 'Hikes priced' }])
})

test('synthesis gets nothing from old states or on the public site', () => {
  assert.equal(boardConditions(board('2026-12-20')), null)
  assert.equal(buildSynthesisContext({}).conditions, null)
})
