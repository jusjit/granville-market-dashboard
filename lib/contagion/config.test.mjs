import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, loadConfig } from './config.mjs'
import registry from './registry.mjs'

const ROOT = fileURLToPath(new URL('../../contagion', import.meta.url))

// Copies the real config, applies one text edit, and returns the validation errors.
function errorsAfter(t, file, from, to) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'contagion-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.cpSync(ROOT, dir, { recursive: true })
  const target = path.join(dir, file)
  const before = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : ''
  const after = from == null ? to : before.replace(from, to)
  assert.notEqual(after, before, `edit did not apply to ${file}`)
  fs.writeFileSync(target, after)
  return loadConfig(dir).errors
}
const OIL = 'scenarios/oil_shock_inflation.yaml'

test('the committed config is valid and the compiled registry matches it', () => {
  const { registry: fresh, errors } = loadConfig(ROOT)
  assert.deepEqual(errors, [])
  assert.deepEqual(registry, JSON.parse(JSON.stringify(fresh)))
  assert.match(compile(fresh), /^\/\/ GENERATED/)
})

const cases = [
  ['trigger with both a test and an event', 'scenarios/dollar_trust_loss.yaml', '  event: {', '  within_weekdays: 5\n  event: {', /trigger/],
  ['broken YAML', OIL, 'status: active', 'status: [active', /oil_shock_inflation\.yaml: not valid YAML/],
  ['missing falsifiers', OIL, /falsifiers:[\s\S]*?analogs:/, 'analogs:', /required property 'falsifiers'/],
  ['unknown status', OIL, 'status: active', 'status: live', /status must be equal.*watching/],
  ['unknown field such as a probability', OIL, 'status: active', 'status: active\nprobability: 0.4', /additional properties \("probability"\)/],
  ['node that does not exist', OIL, '    - stagflation\n', '    - stagflashun\n', /nodes "stagflashun", which does not exist/],
  ['edge to a node outside the chain', OIL, '    - stagflation\n', '', /uses "stagflation", which is not in chain\.nodes/],
  ['chain that loops', OIL, 'from: basis_trade_stress\n      to: fed_liquidity_support', 'from: basis_trade_stress\n      to: oil_supply_shock', /loops back/],
  ['reversed lag', OIL, 'lag_days: [5, 60]', 'lag_days: [60, 5]', /must be \[min, max\]/],
  ['condition on a missing indicator', OIL, 'indicator: brent_change_60d, op: lte', 'indicator: brent_chg, op: lte', /indicators "brent_chg", which does not exist/],
  ['analog that ends before it starts', OIL, 'end: "2022-10-31"', 'end: "2022-01-31"', /ends before it starts/],
  ['analog end that is neither a date nor ongoing', OIL, 'end: ongoing', 'end: soon', /analogs\/2\/end/],
  ['unknown fork', OIL, 'forks: [oil_rates_driver', 'forks: [nope', /forks "nope"/],
  ['indicator weights', 'nodes/core.yaml', 'role: key, side: high }', 'role: key, side: high, weight: 2 }', /additional properties \("weight"\)/],
  ['rule that can never be met', 'nodes/core.yaml', 'count: 2', 'count: 3', /rule needs 3 key indicators but only 2/],
  ['low-confidence data as key', 'nodes/core.yaml', 'id: coreweave_cds_level, role: supporting', 'id: coreweave_cds_level, role: key', /low-confidence/],
  ['side without thresholds', 'nodes/core.yaml', 'id: brent_level, role: key, side: high', 'id: brent_level, role: key, side: low', /no low thresholds/],
  ['thresholds out of order', 'indicators/core.yaml', 'value: 1.25', 'value: 0.9', /more extreme from watch to break/],
  ['unquoted comma in inline text', 'indicators/core.yaml', 'rationale: Twice the Sahm rule level.', 'rationale: Twice the level, roughly.', /put text containing a comma in quotes/],
  ['threshold without a rationale', 'indicators/core.yaml', ', rationale: Repo borrowing costs clearly above what banks earn on reserves.', '', /required property 'rationale'/],
  ['episode anchor without its episode', 'indicators/core.yaml', 'episode: August 2024, ', '', /required property 'episode'/],
  ['unknown series', 'indicators/core.yaml', '[{ series: vxtlt }]', '[{ series: move }]', /series "move"/],
  ['duplicate id', 'series/rates.yaml', '- id: us_5y', '- id: us_2y', /id already used/],
  ['fork testing a hidden value', 'forks/core.yaml', 'shows: [oil_10y_correlation_30d, brent_change_60d]', 'shows: [oil_10y_correlation_30d]', /"shows" does not list it/],
]
for (const [name, file, from, to, expected] of cases) {
  test(`rejects ${name}`, t => {
    const errors = errorsAfter(t, file, from, to)
    assert.ok(errors.some(e => expected.test(e)), `got: ${errors.join(' | ') || 'no errors'}`)
    assert.ok(errors.every(e => /^(series|indicators|nodes|forks|scenarios)\//.test(e)), 'each message names its file')
  })
}

test('a new scenario needs only a new YAML file', t => {
  const text = `id: demo
title: Demo scenario
thesis: Treasury volatility reaches credit markets through leveraged funds that must sell.
status: watching
created: "2026-12-27"
chain:
  nodes: [treasury_volatility, credit_spreads_widening]
  edges:
    - { from: treasury_volatility, to: credit_spreads_widening, mechanism: Volatility forces funds to sell., lag_days: [0, 30] }
forks: []
falsifiers: [{ text: Credit spreads stay calm for a month. }]
analogs: []
`
  assert.deepEqual(errorsAfter(t, 'scenarios/demo.yaml', null, text), [])
})
