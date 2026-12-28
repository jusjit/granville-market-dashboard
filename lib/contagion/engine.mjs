// Turns stored series into indicator, node, edge, fork and scenario states. Pure: no network, no clock.
// Every date is judged only on values already published by then, so live runs and replays share this code.
// Output is descriptive: states, counts and raw values. No scores, probabilities or trade signals.

const DAY = 86400000
const ms = iso => Date.parse(`${iso}T00:00:00Z`)
const iso = t => new Date(t).toISOString().slice(0, 10)
const LADDER = ['normal', 'watch', 'stress', 'break']
export const rank = state => LADDER.indexOf(state) // -1 when there is no usable reading
export const elevated = state => rank(state) >= 1

// A link counts as moving when its downstream readings shift toward stress over MOVE_DAYS by at least
// MOVE_SIGMA of their own usual move. Dips of up to GAP_DAYS do not restart the clock on a condition.
export const MOVE_DAYS = 28
export const MOVE_SIGMA = 1
export const GAP_DAYS = 7
const TIMELINE_DAYS = 420
// A scenario is "building" while at least half of its conditions with data are on, and "sustained"
// once that has held for SUSTAINED_DAYS weekdays in a row. One with a trigger also needs that trigger
// to have been met recently, and can set its own number of conditions. A slow scenario can ask for more days.
export const SUSTAINED_DAYS = 5

// ── Indicator lines ─────────────────────────────────────────────────────────
// history: { series_id: { dates: [...], vals: [...] } } in date order.
function combineInputs(ind, history) {
  const inputs = ind.inputs.map(i => ({ scale: i.scale ?? 1, h: history[i.series] ?? { dates: [], vals: [] } }))
  const rest = inputs.slice(1).map(i => new Map(i.h.dates.map((d, k) => [d, i.h.vals[k]])))
  const out = []
  inputs[0].h.dates.forEach((date, k) => {
    // Only dates that every input has. A missing day is skipped, not filled.
    const row = [inputs[0].h.vals[k], ...rest.map(m => m.get(date))]
    if (row.some(v => v == null || !Number.isFinite(v))) return
    const v = row.map((x, i) => x * inputs[i].scale)
    if (ind.combine === 'ratio') { if (v[1] !== 0) out.push({ date, value: v[0] / v[1] }) }
    else if (ind.combine === 'change_correlation') out.push({ date, pair: v })
    else out.push({ date, value: v.reduce((a, b) => a + b, 0) })
  })
  return out
}

function correlation(a, b) {
  const mean = x => x.reduce((s, v) => s + v, 0) / x.length
  const ma = mean(a), mb = mean(b)
  let sab = 0, saa = 0, sbb = 0
  a.forEach((x, i) => { sab += (x - ma) * (b[i] - mb); saa += (x - ma) ** 2; sbb += (b[i] - mb) ** 2 })
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : null
}

// Three-month average unemployment minus its low over the previous 12 months, by calendar month.
function sahmGap(points) {
  const month = d => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7))
  const raw = new Map(points.map(p => [month(p.date), p.value]))
  const avg = m => { const v = [m, m - 1, m - 2].map(k => raw.get(k)); return v.includes(undefined) ? null : (v[0] + v[1] + v[2]) / 3 }
  return points.map(({ date }) => {
    const now = avg(month(date))
    const before = Array.from({ length: 12 }, (_, i) => avg(month(date) - 1 - i)).filter(v => v !== null)
    return { date, value: now === null || before.length < 9 ? null : now - Math.min(...before) }
  })
}

const TRANSFORMS = {
  level: p => p,
  sahm_gap: sahmGap,
  change: (p, { periods, as }) => p.map(({ date, value }, i) => {
    const base = p[i - periods]?.value
    if (base === undefined) return { date, value: null }
    if (as === 'percent') return { date, value: base > 0 ? (value / base - 1) * 100 : null }
    return { date, value: value - base }
  }),
  zscore: (p, { periods }) => p.map(({ date, value }, i) => {
    if (i < periods - 1) return { date, value: null }
    const w = p.slice(i - periods + 1, i + 1).map(x => x.value)
    const mean = w.reduce((a, b) => a + b, 0) / periods
    const sd = Math.sqrt(w.reduce((a, b) => a + (b - mean) ** 2, 0) / (periods - 1))
    return { date, value: sd > 0 ? (value - mean) / sd : null }
  }),
  // Value divided by the average of the observations just before it.
  vs_average: (p, { periods }) => p.map(({ date, value }, i) => {
    if (i < periods) return { date, value: null }
    const mean = p.slice(i - periods, i).reduce((a, x) => a + x.value, 0) / periods
    return { date, value: mean > 0 ? value / mean : null }
  }),
  percentile: (p, { periods }) => p.map(({ date, value }, i) => (
    i < periods - 1 ? { date, value: null } : { date, value: (p.slice(i - periods + 1, i + 1).filter(x => x.value <= value).length / periods) * 100 })),
  rolling: (p, { periods }) => p.map(({ date }, i) => {
    if (i < periods) return { date, value: null }
    const change = side => Array.from({ length: periods }, (_, k) => p[i - k].pair[side] - p[i - k - 1].pair[side])
    return { date, value: correlation(change(0), change(1)) }
  }),
}

export function buildLine(ind, history) {
  return TRANSFORMS[ind.transform.type](combineInputs(ind, history), ind.transform).filter(p => p.value !== null && Number.isFinite(p.value))
}

export function quantile(sorted, pct) {
  const pos = (sorted.length - 1) * pct / 100, low = Math.floor(pos)
  return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (pos - low)
}

// ── Engine ──────────────────────────────────────────────────────────────────
// known: dates on or after this use every stored value. Earlier dates use each series' usual
// publication lag instead, because the store cannot say when old values first appeared.
export function createEngine(registry, history, { known = '9999-12-31' } = {}) {
  const lines = {}, days = new Map()
  for (const ind of Object.values(registry.indicators)) {
    const points = buildLine(ind, history)
    const inputs = ind.inputs.map(i => registry.series[i.series])
    lines[ind.id] = {
      ind, points, times: points.map(p => ms(p.date)), values: points.map(p => p.value), cuts: new Map(), sigma: new Map(),
      lag: Math.max(...inputs.map(s => s.expected_lag_days)) * DAY,
      staleAfter: Math.max(...inputs.map(s => s.stale_after_days)),
      inputs: inputs.map(s => ({ times: (history[s.id]?.dates ?? []).map(ms), lag: s.expected_lag_days * DAY, staleAfter: s.stale_after_days })),
    }
  }

  // Index of the last item dated on or before t.
  const lastAt = (times, t) => {
    let lo = 0, hi = times.length
    while (lo < hi) { const mid = (lo + hi) >> 1; if (times[mid] <= t) lo = mid + 1; else hi = mid }
    return lo - 1
  }
  const cutoff = (date, lag) => ms(date) - (date >= known ? 0 : lag)

  function thresholdsAt(line, i) {
    if (!line.cuts.has(i)) {
      const { thresholds = {}, history: h } = line.ind
      let sorted = null
      if (h && line.times[i] - line.times[0] >= h.min_years * 365.25 * DAY) {
        const from = lastAt(line.times, line.times[i] - h.lookback_years * 365.25 * DAY) + 1
        sorted = Float64Array.from(line.values.slice(from, i + 1)).sort()
      }
      const resolve = l => l.value ?? (sorted ? quantile(sorted, l.percentile) : null)
      line.cuts.set(i, Object.fromEntries(Object.entries(thresholds).map(([side, l]) => [side, { watch: resolve(l.watch), stress: resolve(l.stress), break: resolve(l.break) }])))
    }
    return line.cuts.get(i)
  }

  // upTo: read the value on this earlier day. Staleness is still judged on the newest observation.
  function indicatorAt(id, date, upTo = date) {
    const line = lines[id]
    const newest = lastAt(line.times, cutoff(date, line.lag)), i = Math.min(newest, lastAt(line.times, ms(upTo)))
    if (i < 0) return { status: 'no_data', value: null, date: null, sides: {}, index: -1 }
    const age = t => (ms(date) - t) / DAY
    const stale = age(line.times[newest]) > line.staleAfter
      || line.inputs.some(s => { const k = lastAt(s.times, cutoff(date, s.lag)); return k < 0 || age(s.times[k]) > s.staleAfter })
    const value = line.values[i], cuts = thresholdsAt(line, i), sides = {}
    for (const [side, c] of Object.entries(cuts)) {
      const past = level => (side === 'high' ? value >= c[level] : value <= c[level])
      sides[side] = stale ? 'stale' : c.watch === null ? 'short_history' : past('break') ? 'break' : past('stress') ? 'stress' : past('watch') ? 'watch' : 'normal'
    }
    return { status: stale ? 'stale' : 'ok', value, date: line.points[i].date, sides, thresholds: cuts, index: i }
  }

  function nodeState(node, ind) {
    const keys = node.indicators.filter(r => r.role === 'key').map(r => ({ id: r.id, state: ind[r.id].sides[r.side] ?? ind[r.id].status }))
    const usable = keys.filter(k => rank(k.state) >= 0)
    const needed = node.rule.type === 'at_least' ? node.rule.count : 1
    const missing = keys.filter(k => rank(k.state) < 0).map(k => k.id)
    if (usable.length < needed) return { state: 'no_data', missing, drivers: [] }
    // The needed-th most stressed key reading. With one needed, that is simply the worst.
    const state = LADDER[usable.map(k => rank(k.state)).sort((a, b) => b - a)[needed - 1]]
    return { state, missing, drivers: state === 'normal' ? [] : usable.filter(k => rank(k.state) >= rank(state)).map(k => k.id) }
  }

  // Indicators, nodes and conditions for one date. Cached, because edges look back over many days.
  function dayAt(date) {
    if (!days.has(date)) {
      const indicators = Object.fromEntries(Object.keys(lines).map(id => [id, indicatorAt(id, date)]))
      const nodes = Object.fromEntries(Object.values(registry.nodes).map(n => [n.id, nodeState(n, indicators)]))
      days.set(date, { indicators, nodes })
    }
    return days.get(date)
  }

  // true, false, or null when the data needed to decide is missing.
  function test(c, day) {
    if (c.all || c.any) {
      const results = (c.all ?? c.any).map(x => test(x, day)), decisive = !c.all
      return results.includes(decisive) ? decisive : results.includes(null) ? null : !decisive
    }
    if (c.node) { const s = day.nodes[c.node].state; return rank(s) < 0 ? null : rank(s) >= rank(c.at_least) }
    const r = day.indicators[c.indicator]
    if (c.at_least) { const s = r.sides[c.side]; return rank(s) < 0 ? null : rank(s) >= rank(c.at_least) }
    if (r.status !== 'ok') return null
    return { gt: r.value > c.value, gte: r.value >= c.value, lt: r.value < c.value, lte: r.value <= c.value }[c.op]
  }

  // First day of the current run at watch or worse, or null.
  function elevatedSince(nodeId, date) {
    if (!elevated(dayAt(date).nodes[nodeId].state)) return null
    let start = ms(date)
    for (let t = start - DAY; t >= ms(date) - TIMELINE_DAYS * DAY && start - t <= GAP_DAYS * DAY; t -= DAY) {
      if (elevated(dayAt(iso(t)).nodes[nodeId].state)) start = t
    }
    return iso(start)
  }

  function movesTowardStress(ref, date) {
    const r = dayAt(date).indicators[ref.id], line = lines[ref.id]
    if (r.status !== 'ok') return null
    const moveAt = i => { const k = lastAt(line.times, line.times[i] - MOVE_DAYS * DAY); return k < 0 ? null : line.values[i] - line.values[k] }
    const now = moveAt(r.index)
    if (now === null) return null
    if (!line.sigma.has(r.index)) {
      const years = line.ind.history?.lookback_years ?? 10
      const moves = []
      for (let i = r.index; i >= 0 && line.times[i] >= line.times[r.index] - years * 365.25 * DAY; i--) { const m = moveAt(i); if (m !== null) moves.push(m) }
      line.sigma.set(r.index, moves.length >= 12 ? Math.sqrt(moves.reduce((s, m) => s + m * m, 0) / moves.length) : null)
    }
    const sigma = line.sigma.get(r.index)
    return sigma ? (ref.side === 'high' ? now : -now) >= MOVE_SIGMA * sigma : null
  }

  function edgeAt(edge, date) {
    const day = dayAt(date), up = day.nodes[edge.from].state, down = day.nodes[edge.to].state
    if (rank(up) < 0) return { state: 'no_data', reason: edge.from }
    if (!elevated(up)) return { state: 'inactive' }
    const upstreamSince = elevatedSince(edge.from, date), downstreamSince = elevatedSince(edge.to, date)
    const waited = (ms(date) - ms(upstreamSince)) / DAY
    const node = registry.nodes[edge.to]
    const moves = node.indicators.filter(r => r.role === 'key').map(r => movesTowardStress(r, date))
    const moving = moves.filter(m => m === true).length >= (node.rule.count ?? 1)
    const confirmed = edge.confirms_if ? test(edge.confirms_if, day) : null
    const detail = { upstreamSince, downstreamSince, waited, moving, confirmed, downstreamFirst: !!downstreamSince && downstreamSince < upstreamSince }
    if (elevated(down) || moving) return { state: confirmed ? 'confirmed' : 'active', ...detail }
    if (rank(down) < 0) return { state: 'no_data', reason: edge.to, ...detail }
    return { state: waited > edge.lag_days[1] ? 'overdue' : 'waiting', ...detail }
  }

  function forkAt(fork, date) {
    const day = dayAt(date)
    const results = fork.branches.map(b => ({ id: b.id, met: test(b.when, day) }))
    const met = results.filter(r => r.met === true)
    const state = met.length === 1 ? met[0].id : met.length > 1 ? 'unclear' : results.some(r => r.met === null) ? 'no_data' : 'none'
    const values = Object.fromEntries(fork.shows.map(i => { const r = day.indicators[i]; return [i, { value: r.value, date: r.date, status: r.status }] }))
    return { state, values }
  }

  const isWeekend = t => [0, 6].includes(new Date(t).getUTCDay())
  // The indicators a test names, all read on the latest day that every one of them covers.
  const named = c => (c.all ?? c.any)?.flatMap(named) ?? [c.indicator]
  function alignedDay(condition, date) {
    const ids = [...new Set(named(condition))], latest = ids.map(id => dayAt(date).indicators[id].date)
    const common = latest.includes(null) ? date : latest.sort()[0]
    return { indicators: Object.fromEntries(ids.map(id => [id, indicatorAt(id, date, common)])) }
  }
  // When the trigger was last met within its window. Null for a scenario without one.
  function triggerAt(s, date) {
    if (!s.trigger) return null
    const { event } = s.trigger
    if (event) return date >= event.start && !(date > event.end) ? { state: 'met', last: event.start } : { state: 'not_met', last: null }
    let left = s.trigger.within_weekdays
    const met = d => test(s.trigger.when, s.trigger.same_dates ? alignedDay(s.trigger.when, d) : dayAt(d))
    const now = met(date)
    if (now) return { state: 'met', last: date }
    for (let t = ms(date) - (isWeekend(ms(date)) ? 0 : DAY); left > 1; t -= DAY) {
      if (isWeekend(t)) continue
      left--
      if (met(iso(t))) return { state: 'met', last: iso(t) }
    }
    return { state: now === null ? 'no_data' : 'not_met', last: null }
  }

  const raised = new Map()
  function raisedOn(s, date) {
    const key = `${s.id}|${date}`
    if (!raised.has(key)) raised.set(key, enoughOn(s, date) && (triggerAt(s, date)?.state ?? 'met') === 'met')
    return raised.get(key)
  }
  function enoughOn(s, date) {
    const states = s.chain.nodes.map(n => dayAt(date).nodes[n].state), usable = states.filter(x => rank(x) >= 0)
    return usable.length >= states.length / 2 && usable.filter(elevated).length >= (s.trigger?.needs ?? usable.length / 2)
  }

  function stageAt(s, date) {
    if (!raisedOn(s, date)) return { state: 'none' }
    let since = date, days = 0
    for (let t = ms(date); t >= ms(date) - TIMELINE_DAYS * DAY; t -= DAY) {
      if (isWeekend(t)) continue
      if (!raisedOn(s, iso(t))) break
      since = iso(t)
      days++
    }
    return { state: days >= (s.sustained_after_weekdays ?? SUSTAINED_DAYS) ? 'sustained' : 'building', since, days }
  }

  function scenarioAt(s, date) {
    const { nodes, edges } = s.chain, day = dayAt(date)
    const links = edges.map(e => ({ from: e.from, to: e.to, ...edgeAt(e, date) }))
    const live = l => l.state === 'active' || l.state === 'confirmed'
    const depth = {}
    const depthOf = n => (depth[n] ??= Math.max(0, ...edges.filter(e => e.to === n).map(e => depthOf(e.from) + 1)))
    const lit = nodes.filter(n => elevated(day.nodes[n].state))
    // A condition counts as reached when it starts the chain or a live link leads into it.
    const reached = lit.filter(n => depthOf(n) === 0 || links.some(l => l.to === n && live(l)))
    const furthest = reached.reduce((best, n) => (best === null || depthOf(n) > depthOf(best) ? n : best), null)
    return {
      stage: stageAt(s, date), trigger: triggerAt(s, date),
      state: furthest ?? 'not_started', atWatch: lit.length, total: nodes.length,
      noData: nodes.filter(n => rank(day.nodes[n].state) < 0), unlinked: lit.filter(n => !reached.includes(n)), links,
      falsifiers: s.falsifiers.map(f => {
        if (!f.when) return { state: 'manual' }
        const r = test(f.when, day)
        return { state: r === null ? 'no_data' : r ? 'met' : 'not_met' }
      }),
    }
  }

  return {
    lines,
    evaluate(date) {
      const { indicators, nodes } = dayAt(date)
      return {
        date, indicators,
        nodes: Object.fromEntries(Object.entries(nodes).map(([id, n]) => [id, { ...n, since: elevatedSince(id, date) }])),
        forks: Object.fromEntries(Object.values(registry.forks).map(f => [f.id, forkAt(f, date)])),
        scenarios: Object.fromEntries(Object.values(registry.scenarios).filter(s => s.status !== 'archived').map(s => [s.id, scenarioAt(s, date)])),
      }
    },
  }
}
