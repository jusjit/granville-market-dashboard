// Runs the contagion data feeds from this PC, using keys in .env.
//   node scripts/contagion-ingest.mjs --dry-run        fetch full history and print it; stores nothing
//   node scripts/contagion-ingest.mjs                  store new values (first run loads history since 2010)
//   node scripts/contagion-ingest.mjs --full           also re-check all stored history for revisions
//   add --only=us_10y,vix to limit it to some series
import fs from 'node:fs'
import { createHttp, fetchSeries } from '../lib/contagion/adapters.mjs'
import { createDb, HISTORY_START, nyToday, runIngest } from '../lib/contagion/ingest.mjs'
import registry from '../lib/contagion/registry.mjs'

const env = { ...process.env }
for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] ??= m[2].trim()
}
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',')
const today = nyToday()

if (process.argv.includes('--dry-run')) {
  const get = createHttp()
  let failed = 0
  for (const s of Object.values(registry.series)) {
    if (s.adapter === 'manual' || (only && !only.includes(s.id))) continue
    try {
      const rows = await fetchSeries(s, { since: HISTORY_START, today, env, get })
      if (!rows.length) throw new Error('no values')
      const last = rows.at(-1)
      const age = (Date.parse(today) - Date.parse(last.date)) / 86400000
      console.log(`${s.id.padEnd(28)} ${String(rows.length).padStart(5)}  ${rows[0].date} -> ${last.date}  ${last.value.toPrecision(6).padStart(12)} ${s.units}${age > s.stale_after_days ? `  STALE (${age} days)` : ''}`)
    } catch (e) { failed++; console.log(`${s.id.padEnd(28)} ERROR ${e.message}`) }
  }
  console.log(failed ? `${failed} failed` : 'all sources OK')
} else {
  const db = createDb({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY })
  const { results } = await runIngest({
    registry, db, env, only, today, full: process.argv.includes('--full'),
    onResult: r => console.log(`${r.series_id.padEnd(28)} ${r.status === 'ok' ? `+${r.rows_new} new, ${r.rows_revised} revised, latest ${r.latest_date}` : `ERROR ${r.error}`}`),
  })
  const bad = results.filter(r => r.status === 'error').length
  console.log(`${results.length - bad} of ${results.length} series OK`)
  process.exitCode = bad ? 1 : 0
}
