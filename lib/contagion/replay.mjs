// Scores the engine on past dates. Rules: docs/contagion/REPLAY_RULES.md. Pure: no network, no clock.
import { createEngine, rank } from './engine.mjs'

const DAY = 86400000
const ms = d => Date.parse(`${d}T00:00:00Z`)
const iso = t => new Date(t).toISOString().slice(0, 10)
export const shift = (d, n) => iso(ms(d) + n * DAY)
export const REPLAY_START = '2013-04-01' // three years of history for the first alert levels
const RUN_UP = 30, MAX_AFTER = 60, RUN_GAP = 7, ALARM_GAP = 30, DROP = -5, DROP_DAYS = 60

export function weekdays(from, to) {
  const out = []
  for (let t = ms(from); t <= ms(to); t += DAY) if (![0, 6].includes(new Date(t).getUTCDay())) out.push(iso(t))
  return out
}

// The same config with different percentile levels. Levels set by hand are left alone.
export function withPercentiles(registry, [watch, stress, brk]) {
  const levels = { watch, stress, break: brk }
  const indicators = Object.fromEntries(Object.entries(registry.indicators).map(([id, ind]) => [id, {
    ...ind,
    thresholds: ind.thresholds && Object.fromEntries(Object.entries(ind.thresholds).map(([side, l]) => [side,
      Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v.percentile == null ? v : { ...v, percentile: side === 'high' ? levels[k] : 100 - levels[k] }]))])),
  }]))
  return { ...registry, indicators }
}

// Condition, link, fork, stage and trigger states for each date.
export function replay(registry, history, dates) {
  const engine = createEngine(registry, history)
  const out = { dates, nodes: {}, edges: {}, forks: {}, stages: {}, triggers: {} }
  const put = (group, id, state) => (group[id] ??= []).push(state)
  for (const date of dates) {
    const r = engine.evaluate(date)
    for (const [id, n] of Object.entries(r.nodes)) put(out.nodes, id, n.state)
    for (const [id, f] of Object.entries(r.forks)) put(out.forks, id, f.state)
    for (const [id, s] of Object.entries(r.scenarios)) {
      for (const l of s.links) put(out.edges, `${id}/${l.from}>${l.to}`, l.state)
      put(out.stages, id, s.stage.state)
      if (s.trigger) put(out.triggers, id, s.trigger.state)
    }
  }
  return out
}

// true, false or null (no usable reading) per date. hold: consecutive weekdays needed before a condition counts.
export function isOn(states, { level = 'watch', hold = 1 } = {}) {
  let streak = 0, was = false
  return states.map(s => {
    if (rank(s) < 0) { streak = 0; was = false; return null }
    streak = rank(s) >= rank(level) ? streak + 1 : 0
    was = streak >= hold || (was && streak > 0)
    return was
  })
}

// Runs of "on", joined across short gaps.
export function runs(dates, on, gap = RUN_GAP) {
  const out = []
  dates.forEach((d, i) => {
    if (!on[i]) return
    const last = out.at(-1)
    if (last && ms(d) - ms(last.end) <= gap * DAY + DAY) last.end = d
    else out.push({ start: d, end: d })
  })
  return out
}

export function episodeWindow(e, today) {
  const cap = shift(e.acute.date, MAX_AFTER), end = e.end === 'ongoing' ? today : e.end
  return { runUp: shift(e.start, -RUN_UP), start: e.start, acute: e.acute.date, end: end < cap ? end : cap }
}

export function scoreCondition(dates, on, w) {
  const inWindow = runs(dates, on).filter(r => r.end >= w.runUp && r.start <= w.end)
  const fresh = inWindow.filter(r => r.start >= w.runUp)
  const early = fresh.find(r => r.start < w.acute)
  if (early) return { result: 'early', first: early.start, lead: Math.round((ms(w.acute) - ms(early.start)) / DAY) }
  const before = inWindow.find(r => r.start < w.runUp && r.end >= w.start)
  if (before) return { result: 'already_on', first: before.start }
  if (fresh.length) return { result: 'late', first: fresh[0].start, lead: Math.round((ms(w.acute) - ms(fresh[0].start)) / DAY) }
  const usable = dates.some((d, i) => d >= w.runUp && d < w.acute && on[i] !== null)
  return { result: usable ? 'missed' : 'no_data' }
}

// Share of random stretches, as long as the run-up plus start-to-worst-day, in which a new run begins.
export function chance(dates, on, w) {
  const length = ms(w.acute) - ms(w.runUp), last = ms(dates.at(-1)), starts = runs(dates, on).map(r => ms(r.start))
  let tried = 0, hit = 0
  dates.forEach((d, i) => {
    const t = ms(d)
    if (on[i] === null || t + length > last) return
    tried++
    if (starts.some(s => s >= t && s < t + length)) hit++
  })
  return tried ? hit / tried : null
}

// spx: { dates, vals }. Returns the lowest close in the next 60 days, in percent from the alarm-day close.
export function worstDrop(spx, date) {
  const i = spx.dates.findLastIndex(d => d <= date)
  if (i < 0) return null
  const until = shift(date, DROP_DAYS), next = spx.vals.filter((_, k) => k >= i && spx.dates[k] <= until)
  return (Math.min(...next) / spx.vals[i] - 1) * 100
}

// triggers: daily trigger states, for a scenario that has one. needs: its own number of conditions.
export function alarms(dates, onByNode, nodes, windows, spx, { triggers, needs } = {}) {
  const active = dates.map((_, i) => {
    const usable = nodes.filter(n => onByNode[n][i] !== null)
    return (!triggers || triggers[i] === 'met') && usable.length >= nodes.length / 2 && usable.filter(n => onByNode[n][i]).length >= (needs ?? usable.length / 2)
  })
  return gradeAlarms(dates, active, windows, spx)
}

export function gradeAlarms(dates, active, windows, spx) {
  return runs(dates, active, ALARM_GAP - 1).map(r => {
    const episode = windows.find(w => r.end >= w.runUp && r.start <= w.end)
    const drop = worstDrop(spx, r.start)
    return { ...r, drop, kind: episode ? 'episode' : drop <= DROP ? 'other_stress' : 'false', episode: episode?.id }
  })
}

// How each link behaved: when the cause switched on, did the effect switch on within the usual lag,
// and how often would that happen from a random day?
export function linkRecord(dates, onFrom, onTo, [, max]) {
  const starts = runs(dates, onTo).map(r => ms(r.start)), last = ms(dates.at(-1))
  const follows = t => starts.some(s => s >= t && s <= t + max * DAY)
  const at = new Map(dates.map((d, i) => [d, i]))
  // The effect must have been off the day before, so that a same-day response still counts.
  const open = i => i > 0 && onTo[i - 1] === false && onTo[i] !== null && onFrom[i] !== null && ms(dates[i]) + max * DAY <= last
  const causes = runs(dates, onFrom).filter(r => open(at.get(r.start)))
  const all = dates.filter((_, i) => open(i))
  return {
    causes: causes.length, followed: causes.filter(r => follows(ms(r.start))).length,
    usual: all.length ? all.filter(d => follows(ms(d))).length / all.length : null,
  }
}

// Falls of at least `size` percent from a closing high, each from that high to its low.
export function selloffs(spx, from, size = 10) {
  const out = []
  let peak = null, low = null
  spx.dates.forEach((d, i) => {
    if (d < from) return
    const v = spx.vals[i]
    if (!peak || v >= peak.v) { if (low && low.drop <= -size) out.push({ peak: peak.d, low: low.d, drop: low.drop }); peak = { d, v }; low = null }
    else { const drop = (v / peak.v - 1) * 100; if (!low || drop < low.drop) low = { d, drop } }
  })
  if (low && low.drop <= -size) out.push({ peak: peak.d, low: low.d, drop: low.drop })
  return out
}

// A stricter "early": the run must still be on during the episode itself, before its worst day.
export function onBeforeWorst(dates, on, w, result) {
  return result.result === 'early' && runs(dates, on).some(r => r.start >= w.runUp && r.start < w.acute && r.end >= w.start)
}
