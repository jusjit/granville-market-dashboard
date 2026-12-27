// Fetches every automatic series, stores only new or changed values, and logs each result.
import { randomUUID } from 'node:crypto'
import { createHttp, fetchSeries } from './adapters.mjs'

export const HISTORY_START = '2010-01-01'
const BATCH = 1000

export const nyToday = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

export function createDb({ url, key, fetchImpl = fetch }) {
  if (!url || !key) throw new Error('Supabase is not configured')
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
  async function call(path, options = {}) {
    const r = await fetchImpl(`${url}/rest/v1/${path}`, { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(60000) })
    const text = await r.text()
    if (!r.ok) throw new Error(`database ${path.split('?')[0]} HTTP ${r.status}: ${text.slice(0, 200)}`)
    return text ? JSON.parse(text) : null
  }
  return {
    select: path => call(path),
    rpc: (name, args = {}) => call(`rpc/${name}`, { method: 'POST', body: JSON.stringify(args) }),
    async insert(table, rows) {
      for (let i = 0; i < rows.length; i += BATCH) await call(table, { method: 'POST', body: JSON.stringify(rows.slice(i, i + BATCH)), headers: { Prefer: 'return=minimal' } })
    },
    update: (table, filter, values) => call(`${table}?${filter}`, { method: 'PATCH', body: JSON.stringify(values), headers: { Prefer: 'return=minimal' } }),
    upsert: (table, rows, key) => call(`${table}?on_conflict=${key}`, { method: 'POST', body: JSON.stringify(rows), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
  }
}

// How far back to re-check values already stored.
export const recheckDays = series => (series.revised ? 400 : 45)

const same = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

// stored: Map of date -> current value. An empty map means a first load, where the release
// date can only be estimated from the usual publication lag.
export function planRows(series, fetched, stored, today) {
  const first = stored.size === 0
  const rows = []
  for (const { date, value } of fetched) {
    const old = stored.get(date)
    if (old !== undefined && same(old, value)) continue
    const estimated = addDays(date, series.expected_lag_days)
    rows.push({
      series_id: series.id, date, value, source: series.source,
      released_at: first && estimated < today ? estimated : today,
      quality_flag: first ? 'backfill' : old === undefined ? 'ok' : 'revised',
    })
  }
  return rows
}

async function ingestOne(series, { db, get, env, today, full }) {
  const [latest] = await db.select(`contagion_observations?select=date&series_id=eq.${series.id}&order=date.desc&limit=1`)
  const since = !latest || full ? HISTORY_START : addDays(latest.date < today ? latest.date : today, -recheckDays(series))
  const fetched = await fetchSeries(series, { since, today, env, get })
  if (!fetched.length) throw new Error('the source returned no values')
  let stored = new Map()
  if (latest) {
    const [h] = await db.rpc('contagion_history', { p_series: [series.id], p_from: since })
    stored = new Map(h.dates.map((d, i) => [d, h.vals[i]]))
  }
  const rows = planRows(series, fetched, stored, today)
  await db.insert('contagion_observations', rows)
  const revised = rows.filter(r => r.quality_flag === 'revised').length
  return { rows_new: rows.length - revised, rows_revised: revised, latest_date: fetched.at(-1).date }
}

// Providers run side by side; series from one provider run one at a time.
export async function runIngest({ registry, db, env, only, full = false, http = createHttp(), today = nyToday(), onResult = () => {} }) {
  const run_id = randomUUID()
  const groups = new Map()
  for (const s of Object.values(registry.series)) {
    if (s.adapter === 'manual' || (only && !only.includes(s.id))) continue
    groups.set(s.adapter, [...(groups.get(s.adapter) ?? []), s])
  }
  const results = []
  await Promise.all([...groups.values()].map(async list => {
    for (const series of list) {
      const started = Date.now()
      const entry = { run_id, series_id: series.id, status: 'ok', rows_new: 0, rows_revised: 0, latest_date: null, error: null }
      try {
        Object.assign(entry, await ingestOne(series, { db, get: http, env, today, full }))
      } catch (e) {
        entry.status = 'error'
        entry.error = String(e.message).slice(0, 300)
      }
      entry.duration_ms = Date.now() - started
      results.push(entry)
      onResult(entry)
    }
  }))
  await db.insert('contagion_job_log', results)
  return { run_id, today, results }
}

export function healthReport(registry, rows, today) {
  const byId = new Map(rows.map(r => [r.series_id, r]))
  return Object.values(registry.series).map(s => {
    const r = byId.get(s.id)
    const age = r?.latest_date ? Math.round((Date.parse(today) - Date.parse(r.latest_date)) / 86400000) : null
    return {
      id: s.id, name: s.name, units: s.units, source: s.source, frequency: s.frequency, manual: s.adapter === 'manual',
      firstDate: r?.first_date ?? null, latestDate: r?.latest_date ?? null, latestValue: r?.latest_value ?? null, ageDays: age,
      status: age === null ? 'no_data' : age > s.stale_after_days ? 'stale' : 'fresh',
      lastRun: r?.last_run ?? null, lastError: r?.last_status === 'error' ? r.last_error : null,
      confidence: s.confidence ?? 'normal', qualityNotes: s.quality_notes ?? null, licenseNote: s.license_note ?? null,
    }
  })
}

// Returns { row } or { error } for a value typed in by hand.
export function manualRow(registry, body, today) {
  const series = registry.series[body?.series_id]
  if (!series) return { error: 'Unknown series.' }
  if (series.adapter !== 'manual') return { error: `${series.name} is fetched automatically.` }
  if (!isDate(body.date) || body.date > today) return { error: 'Enter a date that is not in the future.' }
  const value = typeof body.value === 'string' && body.value.trim() === '' ? NaN : Number(body.value ?? NaN)
  if (!Number.isFinite(value)) return { error: 'Enter a number.' }
  if (!isHttpUrl(body.source_url)) return { error: 'Enter the full web address of the source.' }
  return { row: { series_id: series.id, date: body.date, value, source: series.source, source_url: body.source_url, note: text(body.note), released_at: today, quality_flag: 'manual' } }
}

export function annotationRow(registry, body, today) {
  if (!isDate(body?.date) || body.date > today) return { error: 'Enter a date that is not in the future.' }
  if (!text(body.title)) return { error: 'Enter a title.' }
  if (!isHttpUrl(body.source_url)) return { error: 'Enter the full web address of the source.' }
  if (body.node_id && !registry.nodes[body.node_id]) return { error: 'Unknown condition.' }
  return { row: { date: body.date, title: text(body.title), note: text(body.note), source_url: body.source_url, node_id: body.node_id || null } }
}

const text = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 1000) : null)
export const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v
function isHttpUrl(v) {
  try { return ['http:', 'https:'].includes(new URL(v).protocol) } catch { return false }
}
