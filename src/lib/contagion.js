// Client helpers for the contagion section: requests, wording and the map layout. No React here.

export async function contagionApi(path = '', options) {
  const r = await fetch(`/api/contagion${path}`, options)
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`)
  return j
}
export const contagionPost = (action, body) =>
  contagionApi(`?action=${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

// ── States ──────────────────────────────────────────────────────────────────
export const NODE_STATE = {
  normal: { label: 'Normal', color: '#64748b' },
  watch: { label: 'Watch', color: '#fbb315' },
  stress: { label: 'Stress', color: '#f18a59' },
  break: { label: 'Break', color: '#e5484d' },
  no_data: { label: 'No data', color: '#475569' },
  stale: { label: 'Stale data', color: '#475569' },
  short_history: { label: 'Too little history', color: '#475569' },
  unrated: { label: 'Not graded', color: '#64748b' },
}
export const nodeState = s => NODE_STATE[s] ?? NODE_STATE.no_data
export const isElevated = s => s === 'watch' || s === 'stress' || s === 'break'

export const LINK_STATE = {
  confirmed: { label: 'Confirmed', color: '#e2e8f0', width: 3 },
  active: { label: 'Active', color: '#a5b4fc', width: 2.5 },
  waiting: { label: 'Waiting', color: '#94a3b8', width: 1.5, dash: '5 4' },
  overdue: { label: 'No response', color: '#94a3b8', width: 1.5, dash: '2 5' },
  inactive: { label: 'Inactive', color: '#475569', width: 1 },
  no_data: { label: 'No data', color: '#334155', width: 1, dash: '1 4' },
}
export const linkState = s => LINK_STATE[s] ?? LINK_STATE.no_data

const days = n => `${n} day${n === 1 ? '' : 's'}`
// One plain sentence about a link, from its stored state.
export function linkText(link, edge, names) {
  const from = names[edge.from], to = names[edge.to], [min, max] = edge.lag_days
  switch (link?.state) {
    case 'confirmed': case 'active': return `${link.state === 'confirmed' ? 'The confirming test is met.' : `${to} is responding.`}${link.downstreamFirst ? ` But it moved before ${from} did, so this link may not be the cause.` : ''}`
    case 'waiting': return `${from} has been elevated for ${days(link.waited)}. A response usually takes ${min} to ${max} days.`
    case 'overdue': return `${from} has been elevated for ${days(link.waited)}, past the usual ${max}, and ${to} has not responded.`
    case 'inactive': return `${from} is normal, so nothing is being passed on.`
    default: return `Not enough data on ${names[link?.reason] ?? 'one side of this link'}.`
  }
}

// ── Wording ─────────────────────────────────────────────────────────────────
export function fmt(v) {
  if (v == null || !Number.isFinite(v)) return '—'
  const a = Math.abs(v), digits = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : 3
  return v.toLocaleString('en-US', { maximumFractionDigits: digits }).replace('-', '−')
}
export const withUnits = (v, units) => (v == null ? '—' : units === '%' ? `${fmt(v)}%` : units?.startsWith('$') ? `${v < 0 ? '−' : ''}$${fmt(Math.abs(v))}${units.slice(1)}` : ['ratio', 'correlation', 'index'].includes(units) ? fmt(v) : `${fmt(v)} ${units ?? ''}`.trim())
export const fmtDate = iso => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '—')
export const ageDays = (iso, today) => Math.round((Date.parse(today) - Date.parse(iso)) / 86400000)

// Round axis values that cover lo to hi in about four steps.
export function niceTicks(lo, hi) {
  const raw = (hi - lo || Math.abs(hi) || 1) / 4, base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map(m => m * base).find(s => s >= raw * 0.999)
  const first = Math.floor(lo / step + 1e-9), last = Math.max(first + 1, Math.ceil(hi / step - 1e-9))
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(10)))
}

const OPS = { gt: 'above', gte: 'at or above', lt: 'below', lte: 'at or below' }
// Turns a config condition into words, one line per test.
export function conditionLines(c, registry) {
  if (c.all) return c.all.flatMap(x => conditionLines(x, registry))
  if (c.any) return [c.any.flatMap(x => conditionLines(x, registry)).join(', or ')]
  if (c.node) return [`${registry.nodes[c.node].name} at ${nodeState(c.at_least).label.toLowerCase()} or worse`]
  const ind = registry.indicators[c.indicator]
  if (c.at_least) return [`${ind.name} at ${nodeState(c.at_least).label.toLowerCase()} or worse`]
  return [`${ind.name} ${OPS[c.op]} ${withUnits(c.value, ind.units)}`]
}

// The reading of one fork, with what it means.
export function forkReading(fork, state) {
  const branch = fork.branches.find(b => b.id === state?.state)
  if (branch) return { label: branch.label, meaning: branch.meaning, clear: true }
  if (state?.state === 'unclear') return { label: 'Conflicting', meaning: 'More than one test is met.' }
  if (state?.state === 'none') return { label: 'No clear reading', meaning: fork.otherwise }
  return { label: 'No data', meaning: 'At least one input is missing or stale.' }
}

export function eventText(e, registry) {
  const name = id => registry.nodes[id]?.name ?? id
  if (e.kind === 'node') return `${name(e.subject_id)}: ${nodeState(e.from_state).label} → ${nodeState(e.to_state).label}`
  if (e.kind === 'edge') {
    const [from, to] = e.subject_id.split('/')[1].split('>')
    return `Link ${name(from)} → ${name(to)}: ${linkState(e.from_state).label} → ${linkState(e.to_state).label}`
  }
  if (e.kind === 'fork') {
    const f = registry.forks[e.subject_id], read = state => forkReading(f, { state }).label
    return f ? `${f.title}: ${read(e.from_state)} → ${read(e.to_state)}` : e.subject_id
  }
  if (e.subject_id.endsWith('/stage')) return `Stage: ${STAGE[e.from_state]?.label ?? e.from_state} → ${STAGE[e.to_state]?.label ?? e.to_state}`
  if (e.subject_id.endsWith('/trigger')) return `Trigger ${{ met: 'met', not_met: 'no longer met', no_data: 'cannot be checked' }[e.to_state] ?? e.to_state}: ${registry.scenarios[e.subject_id.split('/')[0]]?.trigger?.text ?? ''}`
  const [scenario, falsifier] = e.subject_id.split('/falsifier_')
  if (falsifier) {
    const text = registry.scenarios[scenario]?.falsifiers[falsifier - 1]?.text ?? ''
    return `Evidence against ${{ met: 'now met', not_met: 'no longer met', no_data: 'cannot be checked' }[e.to_state] ?? e.to_state}: ${text}`
  }
  const reached = s => (s === 'not_started' ? 'not started' : name(s))
  return `Furthest point: ${reached(e.from_state)} → ${reached(e.to_state)}`
}

// Changes that belong to one scenario: its conditions, links, forks and falsifiers.
export function scenarioEvents(events, scenario) {
  const nodes = new Set(scenario.chain.nodes), forks = new Set(scenario.forks)
  return events.filter(e => (e.kind === 'node' ? nodes.has(e.subject_id) : e.kind === 'fork' ? forks.has(e.subject_id) : e.subject_id.split('/')[0] === scenario.id))
}

export const STAGE = {
  none: { label: 'Below half' },
  building: { label: 'Building' },
  sustained: { label: 'Sustained' },
}

// Scenarios share conditions, so one market move can raise several at once. For every scenario that is
// building or sustained, this splits its lit conditions into its own and those another such scenario also counts.
export function overlap(registry, states) {
  const raised = Object.values(registry.scenarios).filter(s => s.status !== 'archived' && ['building', 'sustained'].includes(states.scenario[`${s.id}/stage`]?.state))
  const lit = Object.fromEntries(raised.map(s => [s.id, s.chain.nodes.filter(n => isElevated(states.node[n]?.state))]))
  const usedBy = n => raised.filter(s => lit[s.id].includes(n)).map(s => s.id)
  const all = [...new Set(Object.values(lit).flat())]
  return {
    raised: raised.map(s => s.id), conditions: all.length, shared: all.filter(n => usedBy(n).length > 1),
    byScenario: Object.fromEntries(raised.map(s => [s.id, {
      own: lit[s.id].filter(n => usedBy(n).length === 1),
      shared: lit[s.id].filter(n => usedBy(n).length > 1).map(node => ({ node, with: usedBy(node).filter(id => id !== s.id) })),
    }])),
  }
}

// Links where the pressure has arrived but the next condition has not answered.
export function stalledLinks(scenario, states) {
  const s = states.scenario[scenario.id]
  const reached = id => isElevated(states.node[id]?.state) && !s?.unlinked?.includes(id)
  return scenario.chain.edges
    .map(edge => ({ edge, link: states.edge[`${scenario.id}/${edge.from}>${edge.to}`] }))
    .filter(({ edge, link }) => reached(edge.from) && (link?.state === 'waiting' || link?.state === 'overdue'))
}

// Past episodes, oldest first.
export function episodes(registry, today) {
  return Object.values(registry.episodes).map(e => ({ ...e, end: e.end === 'ongoing' ? today : e.end, ongoing: e.end === 'ongoing' })).sort((a, b) => a.start.localeCompare(b.start))
}

// ── Map ─────────────────────────────────────────────────────────────────────
// scenarioId 'all' merges every chain. A link used by two scenarios appears once per pair of nodes.
export function mapGraph(registry, scenarioId) {
  const list = Object.values(registry.scenarios).filter(s => s.status !== 'archived' && (scenarioId === 'all' || s.id === scenarioId))
  const nodes = [...new Set(list.flatMap(s => s.chain.nodes))], edges = new Map()
  for (const s of list) for (const e of s.chain.edges) {
    const key = `${e.from}>${e.to}`
    if (!edges.has(key)) edges.set(key, { ...e, key: `${s.id}/${key}` })
  }
  return { nodes, edges: [...edges.values()] }
}

// Rows run top to bottom, causes above effects. Links that skip rows get invisible stops, so they bend
// around the conditions in between. Merged scenarios can form a loop; links that close one are drawn but ignored for rows.
export function mapLayout({ nodes, edges }, width, { rowHeight = 100, nodeHeight = 60, gap = 10, maxNode = 190 } = {}) {
  const out = Object.fromEntries(nodes.map(n => [n, []])), mark = {}, forward = []
  for (const e of edges) out[e.from].push(e)
  const visit = n => {
    mark[n] = 1
    for (const e of out[n]) { if (mark[e.to] === 1) continue; forward.push(e); if (!mark[e.to]) visit(e.to) }
    mark[n] = 2
  }
  for (const n of [...nodes].sort((a, b) => edges.filter(e => e.to === a).length - edges.filter(e => e.to === b).length)) if (!mark[n]) visit(n)
  const row = Object.fromEntries(nodes.map(n => [n, 0]))
  for (let pass = 0; pass < nodes.length; pass++) for (const e of forward) row[e.to] = Math.max(row[e.to], row[e.from] + 1)

  const rows = Array.from({ length: Math.max(0, ...Object.values(row)) + 1 }, () => [])
  for (const n of nodes) rows[row[n]].push({ id: n })
  const paths = edges.map(e => {
    const [top, bottom] = row[e.from] <= row[e.to] ? [e.from, e.to] : [e.to, e.from]
    const stops = [top]
    for (let r = row[top] + 1; r < row[bottom]; r++) { const id = `~${e.key}~${r}`; rows[r].push({ id, stop: true }); stops.push(id) }
    return { edge: e, stops: [...stops, bottom] }
  })
  const near = {}
  for (const { stops } of paths) stops.slice(1).forEach((b, i) => { (near[b] ??= []).push(stops[i]); (near[stops[i]] ??= []).push(b) })

  const most = Math.max(1, ...rows.map(r => r.filter(x => !x.stop).length)), stopWidth = 14
  const nodeWidth = Math.min(maxNode, ...rows.map(r => {
    const real = r.filter(x => !x.stop).length, stops = r.length - real
    return real ? (width - stops * (stopWidth + gap) - (real - 1) * gap) / real : maxNode
  }), (width - (most - 1) * gap) / most)
  const pos = {}
  const place = r => {
    const total = r.reduce((s, x) => s + (x.stop ? stopWidth : nodeWidth), 0) + gap * (r.length - 1)
    let x = (width - total) / 2
    for (const item of r) { const w = item.stop ? stopWidth : nodeWidth; pos[item.id] = x + w / 2; x += w + gap }
  }
  rows.forEach(place)
  // Order each row by the average position of what it connects to, sweeping down then up.
  for (let sweep = 0; sweep < 6; sweep++) for (const r of sweep % 2 ? [...rows].reverse() : rows) {
    const want = Object.fromEntries(r.map(x => [x.id, near[x.id] ? near[x.id].reduce((s, n) => s + pos[n], 0) / near[x.id].length : pos[x.id]]))
    r.sort((a, b) => want[a.id] - want[b.id])
    place(r)
  }
  const y = r => r * rowHeight + nodeHeight / 2
  return {
    width, height: (rows.length - 1) * rowHeight + nodeHeight, nodeWidth, nodeHeight,
    nodes: nodes.map(id => ({ id, x: pos[id], y: y(row[id]) })),
    edges: paths.map(({ edge, stops }) => {
      const start = Math.min(row[edge.from], row[edge.to])
      const pts = stops.map((s, i) => [pos[s], y(start + i)])
      pts[0][1] += nodeHeight / 2
      pts[pts.length - 1][1] -= nodeHeight / 2 + 5
      const d = pts.slice(1).reduce((path, [x2, y2], i) => { const [x1, y1] = pts[i], mid = (y1 + y2) / 2; return `${path} C${x1},${mid} ${x2},${mid} ${x2},${y2}` }, `M${pts[0].join(',')}`)
      return { ...edge, d, reversed: row[edge.from] > row[edge.to] }
    }),
  }
}

// The layout at this width, or at the smallest wider one that keeps boxes readable (the map then scrolls sideways).
export const MIN_BOX = 86
export function readableLayout(graph, width) {
  let layout = mapLayout(graph, width)
  for (let w = width + 40; layout.nodeWidth < MIN_BOX && w < 4000; w += 40) layout = mapLayout(graph, w)
  return layout
}
