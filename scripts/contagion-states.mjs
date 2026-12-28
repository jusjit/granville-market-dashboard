// Prints what the engine reads, using stored data.
//   node scripts/contagion-states.mjs                     today, prints only
//   node scripts/contagion-states.mjs --as-of=2024-08-05  a past date, using only values published by then
//   node scripts/contagion-states.mjs --save              today, and stores states and changes (use after editing config; the briefing treats these changes as edits)
import fs from 'node:fs'
import { createEngine } from '../lib/contagion/engine.mjs'
import { createDb, nyToday } from '../lib/contagion/ingest.mjs'
import registry from '../lib/contagion/registry.mjs'
import { loadHistory, runStates } from '../lib/contagion/states.mjs'

const env = { ...process.env }
for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] ??= m[2].trim()
}
const db = createDb({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY })
const today = nyToday()
const asOf = process.argv.find(a => a.startsWith('--as-of='))?.slice(8)
let result
if (process.argv.includes('--save') && !asOf) {
  const saved = await runStates({ registry, db, today, rerun: true })
  result = saved.result
  console.log(`stored ${saved.stored} states, ${saved.events.length} changes`)
  for (const e of saved.events) console.log(`  changed: ${e.kind} ${e.subject_id}: ${e.from_state} -> ${e.to_state}`)
} else {
  result = createEngine(registry, await loadHistory(registry, db, { today, asOf }), asOf ? {} : { known: today }).evaluate(asOf ?? today)
}

const n = v => (v === null ? '-' : Number(v.toPrecision(4)))
console.log(`\nAs of ${result.date}\n\nCONDITIONS`)
for (const [id, s] of Object.entries(result.nodes)) {
  console.log(`  ${s.state.padEnd(8)} ${registry.nodes[id].name}${s.since ? ` (since ${s.since})` : ''}${s.missing.length ? `  [unusable: ${s.missing.join(', ')}]` : ''}`)
  for (const r of registry.nodes[id].indicators.filter(r => r.role === 'key')) {
    const i = result.indicators[r.id], c = i.thresholds?.[r.side]
    console.log(`             ${registry.indicators[r.id].name}: ${n(i.value)} ${registry.indicators[r.id].units} on ${i.date}, ${i.sides[r.side] ?? i.status}${c?.watch != null ? ` (watch ${n(c.watch)}, stress ${n(c.stress)}, break ${n(c.break)})` : ''}`)
  }
}
console.log('\nFORKS')
for (const [id, f] of Object.entries(result.forks)) {
  const b = registry.forks[id].branches.find(x => x.id === f.state)
  console.log(`  ${registry.forks[id].title}: ${b ? b.label : f.state === 'none' ? registry.forks[id].otherwise : f.state}\n     ${Object.entries(f.values).map(([k, v]) => `${k} ${n(v.value)}`).join(', ')}`)
}
for (const [id, s] of Object.entries(result.scenarios)) {
  console.log(`\n${registry.scenarios[id].title}\n  ${s.atWatch} of ${s.total} conditions at watch or worse; furthest: ${registry.nodes[s.state]?.name ?? 'none'}${s.unlinked.length ? `; elevated without a live link: ${s.unlinked.map(u => registry.nodes[u].name).join(', ')}` : ''}`)
  for (const l of s.links) console.log(`  ${l.state.padEnd(9)} ${l.from} > ${l.to}${l.waited !== undefined ? ` (upstream ${l.waited}d${l.downstreamFirst ? ', downstream moved first' : ''})` : ''}`)
  s.falsifiers.forEach((f, i) => console.log(`  falsifier ${f.state}: ${registry.scenarios[id].falsifiers[i].text}`))
}
