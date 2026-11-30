import { annotateEvents } from './volsurface'

const keep = list => (list ?? []).filter(s => !s.error).map(s => ({ label: s.label, state: s.state, formatted: s.formatted }))

// Compact, Granville-free synthesis input (2026-11-30). Every part is optional.
export function buildSynthesisContext({ macro, vol, overnight, scorecard }) {
  const pts = vol?.points?.length ? annotateEvents(vol.points, vol.events ?? []).slice(0, 6) : null
  const next = scorecard?.oneDay?.vix9d?.next
  const closure = next?.scored === false && next?.closurePct != null
  return {
    macro: macro ? { volAndRisk: keep(macro.volAndRisk), ratesAndCredit: keep(macro.ratesAndCredit) } : null,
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
