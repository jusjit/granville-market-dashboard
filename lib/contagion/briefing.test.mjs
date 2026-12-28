import test from 'node:test'
import assert from 'node:assert/strict'
import { briefingFacts, buildPrompt, draftFault, MODEL, netEvents, PLAIN, runBriefing, writeBriefing } from './briefing.mjs'

const node = (id, name) => ({ id, name, indicators: [{ id: 'x', role: 'key', side: 'high' }] })
const scenario = (id, title, nodes) => ({ id, title, status: 'watching', chain: { nodes, edges: [] }, forks: [], falsifiers: [{ text: 'It is calm.', when: {} }] })
const registry = {
  indicators: { x: { id: 'x', name: 'Oil price', units: '%' } },
  nodes: { a: node('a', 'Oil shock'), b: node('b', 'Wide spreads'), c: node('c', 'Weak jobs') },
  forks: {},
  scenarios: { s: scenario('s', 'Oil chain (test)', ['a', 'b']), t: scenario('t', 'Credit chain', ['b', 'c']) },
}
const on = (state, since = '2026-12-01') => ({ state, since, drivers: ['x'], missing: [] })
const states = {
  indicator: { x: { state: 'watch', value: 12.5, observed: '2026-12-24' } }, edge: {}, fork: {},
  node: { a: on('stress'), b: on('watch'), c: { state: 'no_data', drivers: [], missing: ['x'] } },
  scenario: { 's/stage': { state: 'building', value: 3, since: '2026-12-22' }, 't/stage': { state: 'none' }, 's/falsifier_1': { state: 'met' }, 't/falsifier_1': { state: 'not_met' } },
}
const event = (id, subject_id, from_state, to_state, more) => ({ id, kind: 'node', subject_id, from_state, to_state, detail: {}, ...more })
const facts = (events, more) => briefingFacts({ registry, states: { ...states, ...more }, events, asOf: '2026-12-28', previous: '2026-12-24' })
const eased = [event(1, 'a', 'break', 'stress')]
const good = 'Changed: Oil shock eased from Break to Stress, with the reading at 12.5% as of Dec 24, 2026.\nUnchanged: Wide spreads remains at Watch.'
const full = (draft, f) => `Bottom line: ${f.bottomLine}\n${draft}\nCaution: ${f.caution}`

test('a move that was undone since the last briefing is not a change', () => {
  assert.deepEqual(netEvents([event(2, 'a', 'stress', 'watch'), event(1, 'a', 'watch', 'stress')]), [])
  assert.equal(netEvents([event(1, 'a', 'normal', 'watch'), event(2, 'a', 'watch', 'stress')])[0].from_state, 'normal')
})

test('the facts list each condition once and separate changed, unchanged, edited and missing', () => {
  const f = facts([...eased, event(2, 'b', 'normal', 'watch', { detail: { rerun: true } }), event(3, 'c', 'normal', 'no_data')])
  assert.deepEqual(f.changed, ['Oil shock: now Stress, was Break. Reading: Oil price 12.5% on Dec 24, 2026'])
  assert.deepEqual(f.unchanged, ['Wide spreads: Watch since Dec 1, 2026. Oil price 12.5% on Dec 24, 2026. Counted in 2 scenarios'])
  assert.deepEqual(f.recalculated, ['Wide spreads: Normal → Watch'])
  assert.equal(f.bottomLine, 'No scenario is sustained. Building: Oil chain (test).')
  assert.equal(f.caution, 'Against "Oil chain": It is calm. No data on Weak jobs.')
  assert.match(buildPrompt(f), /Oil shock: now Stress/)
})

test('losing sight of a stressed condition is news; a quiet source dropping out is not', () => {
  assert.equal(facts([event(1, 'c', 'watch', 'no_data')]).changed.length, 1)
  assert.equal(facts([event(1, 'c', 'normal', 'no_data')]).changed.length, 0)
})

test('a draft is rejected if it says anything the facts do not', () => {
  const f = facts(eased), fault = draft => draftFault(full(draft, f), f)
  assert.equal(fault(good), null)
  assert.match(fault(good.replace('12.5', '13')), /number 13/)
  assert.equal(fault(good.replace('at 12.5%', 'up 12.5%')), null)
  assert.match(fault(good.replace('at 12.5%', 'down 12.5%')), /not a fall/)
  assert.match(fault(good.replace('to Stress', 'to Break')), /now Stress/)
  assert.match(fault(good.replace('Wide spreads remains', 'Oil shock and Wide spreads remain')), /does not belong under Unchanged/)
  assert.match(fault(good.replace('Oil shock eased', 'Wide spreads and Oil shock eased')), /did not change/)
  assert.match(draftFault(full('Changed: nothing.\nUnchanged: Oil shock and Wide spreads are at Watch or Stress.', facts([])), facts([])), /one state per sentence/)
  assert.match(fault(good.replace('Wide spreads', 'Credit')), /exact names/)
  assert.match(fault('Changed: Oil shock moved to Stress on Dec 24, 2026.\nUnchanged: Wide spreads is at Watch.'), /reading date/)
  assert.match(fault(`${good} It will likely spread.`), /likely/)
  assert.match(fault(good.split('\n')[0]), /Unchanged/)
  assert.match(fault(`${good} ${'and so on '.repeat(50)}`), /limit is 150/)
})

test('a rejected draft is retried with the reason, then replaced by the plain version', async () => {
  const f = facts(eased), prompts = []
  const answers = [good.replace('12.5', '99'), good]
  const second = await writeBriefing(f, async p => { prompts.push(p); return answers.shift() })
  assert.equal(second.model, MODEL)
  assert.match(prompts[1], /number 99 is not in the facts/)
  const plain = await writeBriefing(f, async () => { throw new Error('down') })
  assert.equal(plain.model, PLAIN)
  assert.equal(draftFault(plain.text, f), null)
})

test('a briefing is stored with its inputs, and only when a reading changed', async () => {
  const run = async (last, events) => {
    const saved = [], asked = []
    const db = { select: async q => (asked.push(q), q.startsWith('contagion_briefings') ? last : events), insert: async (t, rows) => saved.push([t, rows[0]]) }
    const r = await runBriefing({ registry, db, states, asOf: '2026-12-28', ask: async () => good })
    return { r, saved, asked }
  }
  const last = [{ as_of: '2026-12-24', last_event: 5 }]
  assert.equal((await run(last, [])).r.written, false)
  assert.equal((await run(last, [event(6, 'a', 'break', 'stress', { detail: { rerun: true } })])).saved.length, 0)
  const { saved, asked } = await run(last, [event(9, 'a', 'break', 'stress')])
  assert.match(asked[1], /id=gt\.5/)
  assert.equal(saved[0][0], 'contagion_briefings')
  assert.equal(saved[0][1].inputs.last_event, 9)
  assert.equal(saved[0][1].inputs.facts.changed.length, 1)
  assert.equal((await run([], [event(9, 'a', 'break', 'stress')])).saved[0][1].inputs.facts.previous, null)
})
