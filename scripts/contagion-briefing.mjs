// Prints a briefing without storing it.
//   node scripts/contagion-briefing.mjs                                    today, as a first briefing
//   node scripts/contagion-briefing.mjs --from=2025-04-02 --to=2025-04-07   what a past change would have read like
//   add --facts to print only the facts the model is given
//   add --save (today only) to store it, if a reading changed since the last stored one
import fs from 'node:fs'
import { askModel, briefingFacts, factsText, runBriefing, writeBriefing } from '../lib/contagion/briefing.mjs'
import { createEngine } from '../lib/contagion/engine.mjs'
import { createDb, nyToday } from '../lib/contagion/ingest.mjs'
import registry from '../lib/contagion/registry.mjs'
import { changes, loadHistory, stateRows } from '../lib/contagion/states.mjs'
import { boardView, byKind } from '../lib/contagion/views.mjs'

const env = { ...process.env }
for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] ??= m[2].trim()
}
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const db = createDb({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY })
const ask = prompt => askModel(prompt, { key: env.ONEMIN_KEY ?? env.VITE_1MIN_KEY })
const from = arg('from'), to = arg('to')

if (process.argv.includes('--save')) {
  const board = await boardView({ registry, db, today: nyToday() })
  console.log(await runBriefing({ registry, db, states: board.states, asOf: board.asOf, ask }))
} else {
  let facts
  if (from && to) {
    const [a, b] = await Promise.all([from, to].map(async asOf => stateRows(createEngine(registry, await loadHistory(registry, db, { asOf })).evaluate(asOf))))
    facts = briefingFacts({ registry, states: byKind(b), events: changes(a, b).map((e, id) => ({ ...e, id })), asOf: to, previous: from })
  } else {
    const board = await boardView({ registry, db, today: nyToday() })
    facts = briefingFacts({ registry, states: board.states, events: [], asOf: board.asOf })
  }
  console.log(factsText(facts))
  if (!process.argv.includes('--facts')) console.log('\n=====\n', await writeBriefing(facts, ask))
}
