// Loads stored values, runs the engine for today, saves the states and logs what changed.
import { createEngine } from './engine.mjs'
import { addDays } from './ingest.mjs'

const YEARS_NEEDED = 12 // ten-year threshold window plus the look-back for links

export const seriesUsed = registry => [...new Set(Object.values(registry.indicators).flatMap(i => i.inputs.map(x => x.series)))]

export async function loadHistory(registry, db, { today, asOf }) {
  const ids = seriesUsed(registry), history = {}
  const p_from = addDays(asOf ?? today, -Math.round(YEARS_NEEDED * 365.25))
  for (let i = 0; i < ids.length; i += 10) {
    for (const r of await db.rpc('contagion_history', { p_series: ids.slice(i, i + 10), p_from, p_as_of: asOf ?? null })) history[r.series_id] = { dates: r.dates, vals: r.vals }
  }
  return history
}

// Flattens an evaluation into contagion_states rows.
export function stateRows(result) {
  const { date } = result
  const row = (kind, subject_id, state, value, detail) => ({ kind, subject_id, date, state, value: value ?? null, detail })
  const rows = []
  for (const [id, r] of Object.entries(result.indicators)) {
    // One indicator can have a high and a low side; the stored state is the more stressed of the two.
    const sides = Object.values(r.sides), order = ['break', 'stress', 'watch', 'normal']
    const state = r.status !== 'ok' ? r.status : order.find(s => sides.includes(s)) ?? sides[0] ?? 'unrated'
    rows.push(row('indicator', id, state, r.value, { observed: r.date, sides: r.sides, thresholds: r.thresholds ?? {} }))
  }
  for (const [id, n] of Object.entries(result.nodes)) rows.push(row('node', id, n.state, null, { since: n.since, drivers: n.drivers, missing: n.missing }))
  for (const [id, f] of Object.entries(result.forks)) rows.push(row('fork', id, f.state, null, { values: f.values }))
  for (const [id, { links, falsifiers, state, stage, trigger, ...s }] of Object.entries(result.scenarios)) {
    rows.push(row('scenario', id, state, s.atWatch, s))
    const { state: stageState, ...stageDetail } = stage
    rows.push(row('scenario', `${id}/stage`, stageState, stage.days, stageDetail))
    if (trigger) rows.push(row('scenario', `${id}/trigger`, trigger.state, null, { last: trigger.last }))
    for (const { from, to, state: linkState, ...detail } of links) rows.push(row('edge', `${id}/${from}>${to}`, linkState, null, detail))
    falsifiers.forEach((f, i) => { if (f.state !== 'manual') rows.push(row('scenario', `${id}/falsifier_${i + 1}`, f.state, null, {})) })
  }
  return rows
}

// Indicator moves are left out: they show up through the conditions they drive. An item seen for
// the first time is a starting point, not a change.
export function changes(previous, rows) {
  const before = new Map(previous.map(r => [`${r.kind}|${r.subject_id}`, r.state]))
  return rows.filter(r => r.kind !== 'indicator').flatMap(r => {
    const from_state = before.get(`${r.kind}|${r.subject_id}`)
    return from_state === undefined || from_state === r.state ? [] : [{ kind: r.kind, subject_id: r.subject_id, as_of: r.date, from_state, to_state: r.state, detail: r.detail }]
  })
}

// rerun marks changes that come from edited rules or inputs, so the briefing does not report them as market moves.
export async function runStates({ registry, db, today, rerun = false }) {
  const result = createEngine(registry, await loadHistory(registry, db, { today }), { known: today }).evaluate(today)
  const rows = stateRows(result)
  const [last] = await db.select('contagion_states?select=date&order=date.desc&limit=1')
  const previous = last ? await db.select(`contagion_states?select=kind,subject_id,state&date=eq.${last.date}`) : []
  const events = changes(previous, rows).map(e => (rerun ? { ...e, detail: { ...e.detail, rerun } } : e))
  // Events first: if the second write fails, the next run repeats an event instead of losing it.
  if (events.length) await db.insert('contagion_events', events)
  await db.upsert('contagion_states', rows.map(r => ({ ...r, computed_at: new Date().toISOString() })), 'kind,subject_id,date')
  return { result, events, stored: rows.length }
}
