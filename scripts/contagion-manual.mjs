// Stores one hand-collected value, with the same checks as the Data tab form.
//   node scripts/contagion-manual.mjs --series=ID --date=YYYY-MM-DD --value=N --source=URL --note="..."   add --save to store it
import fs from 'node:fs'
import { createDb, manualRow, nyToday } from '../lib/contagion/ingest.mjs'
import registry from '../lib/contagion/registry.mjs'

const env = { ...process.env }
for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] ??= m[2].trim()
}
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const { row, error } = manualRow(registry, { series_id: arg('series'), date: arg('date'), value: arg('value'), source_url: arg('source'), note: arg('note') }, nyToday())
if (error) { console.error(error); process.exit(1) }
const db = createDb({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY })
const stored = await db.select(`contagion_observations?select=date,value,source_url,note&series_id=eq.${row.series_id}&order=id.desc&limit=5`)
console.log('already stored:', stored)
console.log(process.argv.includes('--save') ? 'storing:' : 'would store (add --save):', row)
if (process.argv.includes('--save')) await db.insert('contagion_observations', [row])
