// Read-only views for the dashboard: the latest stored states, and chart lines for any indicator or series.
import { buildLine } from './engine.mjs'
import { addDays } from './ingest.mjs'

const WARM_UP_DAYS = 900 // longest look-back in any transform (Sahm gap: 15 months; yearly changes: 52 weeks)
export const MAX_LINES = 12
export const CHART_START = '2010-01-01'

export async function boardView({ registry, db, today }) {
  const [last] = await db.select('contagion_states?select=date,computed_at&order=date.desc,computed_at.desc&limit=1')
  const [rows, events, annotations] = await Promise.all([
    last ? db.select(`contagion_states?select=kind,subject_id,state,value,detail&date=eq.${last.date}`) : [],
    db.select('contagion_events?select=id,kind,subject_id,as_of,from_state,to_state&order=id.desc&limit=200'),
    db.select('contagion_annotations?select=id,date,title,note,source_url,node_id&hidden=is.false&order=date.desc&limit=200'),
  ])
  const states = { indicator: {}, node: {}, edge: {}, fork: {}, scenario: {} }
  for (const { kind, subject_id, state, value, detail } of rows) states[kind][subject_id] = { ...detail, state, value }
  return { today, asOf: last?.date ?? null, computedAt: last?.computed_at ?? null, registry, states, events, annotations }
}

// ids name indicators, or raw series written as "series:<id>".
export async function linesView({ registry, db, ids, from = CHART_START }) {
  const known = (set, id) => Object.hasOwn(set, id)
  const items = ids.map(id => {
    const raw = id.startsWith('series:') && id.slice(7)
    if (raw) return known(registry.series, raw) ? { id, ind: { inputs: [{ series: raw }], transform: { type: 'level' } } } : null
    return known(registry.indicators, id) ? { id, ind: registry.indicators[id] } : null
  })
  if (!ids.length || ids.length > MAX_LINES || items.includes(null)) return { error: 'Unknown indicator.' }
  const wanted = [...new Set(items.flatMap(i => i.ind.inputs.map(x => x.series)))], history = {}
  for (const r of await db.rpc('contagion_history', { p_series: wanted, p_from: addDays(from, -WARM_UP_DAYS) })) history[r.series_id] = { dates: r.dates, vals: r.vals }
  return {
    lines: Object.fromEntries(items.map(({ id, ind }) => {
      const points = buildLine(ind, history).filter(p => p.date >= from)
      return [id, { dates: points.map(p => p.date), values: points.map(p => Number(p.value.toPrecision(6))) }]
    })),
  }
}
