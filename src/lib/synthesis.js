import { ageDays, forkReading, isElevated, withUnits } from './contagion.js'
import { annotateEvents } from './volsurface.js'

// Market conditions from the contagion engine: what is at watch or worse, what is calm, and clear fork
// readings. Null when there is no board (public site) or its states are more than 3 days old.
export function boardConditions(board) {
  if (!board?.asOf || ageDays(board.asOf, board.today) > 3) return null
  const { registry, states } = board
  const nodes = Object.values(registry.nodes).map(n => ({ n, s: states.node[n.id] })).filter(x => x.s)
  return {
    asOf: board.asOf,
    elevated: nodes.filter(({ s }) => isElevated(s.state)).map(({ n, s }) => ({
      name: n.name, state: s.state, since: s.since,
      readings: s.drivers.map(id => `${registry.indicators[id].name} ${withUnits(states.indicator[id]?.value, registry.indicators[id].units)}`),
    })),
    normal: nodes.filter(({ s }) => s.state === 'normal').map(({ n }) => n.name),
    forks: Object.values(registry.forks).map(f => ({ title: f.title, ...forkReading(f, states.fork[f.id]) })).filter(f => f.clear).map(({ title, label }) => ({ title, label })),
  }
}

// Compact, Granville-free synthesis input (2026-11-30). Every part is optional.
export function buildSynthesisContext({ board, vol, overnight, scorecard }) {
  const pts = vol?.points?.length ? annotateEvents(vol.points, vol.events ?? []).slice(0, 6) : null
  const next = scorecard?.oneDay?.vix9d?.next
  const closure = next?.scored === false && next?.closurePct != null
  return {
    conditions: boardConditions(board),
    overnight: overnight?.summary ? {
      session: overnight.sessionDate, summary: overnight.summary,
      gapLabel: overnight.gap?.label ?? null, provisional: !!overnight.gap?.provisional,
    } : null,
    volSurface: pts?.map(p => ({
      exp: p.expiration, ivPct: p.spotIV * 100, fwdPct: p.forwardIV != null ? p.forwardIV * 100 : null,
      kink: !!p.kink, events: p.events ?? [],
    })) ?? null,
    oneDay: next ? {
      session: next.session, closure,
      pct: closure ? next.closurePct : next.premiumPct,
      flagged: closure ? !!next.closureFlag : !!next.orig,
      events: [...(next.types ?? []), ...(next.earnings ?? [])],
    } : null,
  }
}

export async function fetchSynthesis(context) {
  const res = await fetch('/api/synthesis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ context }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? `synthesis API ${res.status}`)
  }
  const data = await res.json()
  return data.paragraph
}

// payload = summaryPayload() from treasuryMetrics (computed fields + baselines only)
export async function fetchTreasurySynthesis(payload) {
  const res = await fetch('/api/synthesis?type=treasury', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? `treasury synthesis API ${res.status}`)
  }
  const data = await res.json()
  return data.paragraph
}
