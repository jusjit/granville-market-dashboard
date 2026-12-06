// /api/aggregate-geo-regime — Ben Kim Geo Monitor aggregator
//
// Pulls geopolitical signal data from World Monitor's public API
// (https://github.com/koala73/worldmonitor, AGPL-3.0 — data attribution to
// worldmonitor.app and its upstream providers: PortWatch, ACLED/UCDP, OpenSky,
// EIA), adds FRED macro/market-pricing series, and asks Claude (via 1min.ai,
// same integration pattern as api/synthesis.js) whether an unpriced
// geo-to-markets risk should be flagged. Flagged risks are upserted into the
// Supabase `geopolitical_signals` table; the `log_signal_change` trigger
// appends to `geopolitical_signal_history`, and `current_regime` (a VIEW —
// it never needs an explicit update) recomputes automatically on read.
//
// ── FUTURE CROSS-REPO INTEGRATION (not built yet) ──────────────────────────
// The Granville dashboard will eventually read the `current_regime` view
// (single row: oil_shock_risk / carry_unwind_pressure / drawdown_severity /
// safe_haven_bid severities, 0-100) from the same Supabase project and apply
// each active signal's `granville_modifier` jsonb (position_size_cap,
// alma_reversion_confidence, rule confidence multipliers) as a GATE/WEIGHT on
// Granville timing rules. Geopolitics is never an entry signal itself — a
// flagged regime only caps size or scales confidence on signals the technical
// system already generated. Wiring that consumer lives in the dashboard
// frontend/api and is a separate future step (WIP scaffold on branch
// wip/geo-regime-panel — see CLAUDE.md).
// ────────────────────────────────────────────────────────────────────────────
//
// ── THREE RUN MODES (added 2026-07-12 — diff-gate cost reduction) ──────────
// 1. gated-skip:      material state unchanged since last snapshot -> NO LLM
//                      call. Cheap Supabase read/write only. Logged so the
//                      run history still shows the cron fired.
// 2. gated-triggered: material state changed -> LLM call, but the prompt
//                      sends deltas + chokepoints-always-full + only the
//                      categories that changed, not the full 31-country/
//                      all-category payload. Routine 4h cron uses this mode.
// 3. full-scan:        always calls the LLM with the COMPLETE dataset,
//                      regardless of whether anything changed. Runs 1-2x/day
//                      (see geo-regime-full-scan.yml) so categories_considered/
//                      categories_dismissed_reason periodically covers
//                      everything, not just what moved.
// `?force=1` forces mode 2 (gated-triggered) even with no material change —
// for manual testing of the routine path. `?scan=full` forces mode 3.
// ────────────────────────────────────────────────────────────────────────────
//
// Auth: Authorization: Bearer <SNAPSHOT_SECRET> (same secret as api/snapshot.js,
// already present in Vercel env + GitHub Actions secrets — nothing new to add).
// Triggers: geo-regime-aggregator.yml (every 4h, gated) and
// geo-regime-full-scan.yml (1-2x/day, always full).

import { fetchPhysicalOil } from '../lib/physicalOil.mjs'
import { fetchLatestDebrief, buildRuinsPrompt } from '../lib/ruinsReport.mjs'
import { CORE_QUERIES, GNEWS_QUERY_COUNT, buildQueries, fetchGoogleNews, fetchFollowUps, clusterAndSelect } from '../lib/headlineSources.mjs'

const WM_BASE = process.env.WORLDMONITOR_API_BASE || 'https://www.worldmonitor.app'

const RISK_TO_IMPLICATION = [
  [/oil|energy|hormuz|tanker|lng/i, 'oil_shock_risk'],
  [/carry|yen|boj|jpy/i, 'carry_unwind'],
  [/equity|drawdown|taiwan|conflict/i, 'equity_drawdown_severity'],
  [/haven|gold|flight.to.quality/i, 'safe_haven_bid'],
  [/freight|shipping|chokepoint|suez|red sea|mandeb/i, 'freight_cost_shock'],
]

// World Monitor requires (a) a browser-like User-Agent to pass Cloudflare and
// (b) an anonymous wms_ session token (HMAC-signed, freely mintable via POST
// /api/wm-session, 12h TTL) for the /v1 gateway endpoints. Verified 2026-07:
// bare curl → 403 Cloudflare; UA only → 401 "API key required"; UA + token → 200.
const WM_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36'

async function mintWmSession() {
  const r = await fetch(`${WM_BASE}/api/wm-session`, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: { 'User-Agent': WM_UA, Origin: WM_BASE },
  })
  if (!r.ok) throw new Error(`wm-session mint -> ${r.status}`)
  const setCookie = r.headers.get('set-cookie') || ''
  const m = setCookie.match(/wm-session=([^;]+)/)
  if (!m) throw new Error('wm-session mint: no token cookie in response')
  return decodeURIComponent(m[1])
}

// Error messages are stored and served publicly, so credentials must never survive in them.
const redactKeys = s => String(s).replace(/((?:api_?key|apikey|token)=)[^&\s"]+/gi, '$1REDACTED')

async function fetchJson(url, timeoutMs = 15000, wmToken = null) {
  const headers = { Accept: 'application/json', 'User-Agent': WM_UA }
  if (wmToken) headers['X-WorldMonitor-Key'] = wmToken
  const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers })
  if (!r.ok) throw new Error(`${redactKeys(url)} -> ${r.status}`)
  return r.json()
}

async function fredSeries(id, key) {
  const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&file_type=json&sort_order=desc&limit=5`
  const data = await fetchJson(url, 15000, null)
  const obs = (data.observations ?? []).filter(o => o.value !== '.')
  return obs.map(o => ({ date: o.date, value: Number(o.value) }))
}

// Gather every input; individual source failures degrade rather than abort.
async function gatherSignals() {
  const fredKey = process.env.FRED_KEY
  let wmToken = null
  try { wmToken = await mintWmSession() } catch { /* v1 endpoints will 401 and degrade */ }
  const tasks = {
    hormuz: fetchJson(`${WM_BASE}/api/supply-chain/hormuz-tracker`), // hand-written endpoint, no token needed
    chokepoints: fetchJson(`${WM_BASE}/api/supply-chain/v1/get-chokepoint-status`, 15000, wmToken),
    shippingStress: fetchJson(`${WM_BASE}/api/supply-chain/v1/get-shipping-stress`, 15000, wmToken),
    theaterPosture: fetchJson(`${WM_BASE}/api/military/v1/get-theater-posture`, 15000, wmToken),
    riskScores: fetchJson(`${WM_BASE}/api/intelligence/v1/get-risk-scores`, 15000, wmToken),
    // Broad scan (added 2026-07): cross-stream convergence signals and a
    // compact UCDP conflict summary across ALL countries, so the LLM sees
    // beyond the chokepoint/Taiwan core. get-risk-scores above already returns
    // every Tier-1 country. (list-market-implications and get-regime-history
    // are Pro-gated upstream — verified 401, not usable.)
    crossSourceSignals: fetchJson(`${WM_BASE}/api/intelligence/v1/list-cross-source-signals`, 15000, wmToken),
    ucdpSummary: fetchJson(`${WM_BASE}/api/conflict/v1/list-ucdp-events`, 20000, wmToken)
      .then(d => {
        // Raw feed is 100KB+; reduce to per-country event/death counts.
        const byCountry = {}
        for (const e of d?.events ?? []) {
          const c = e.country ?? 'unknown'
          byCountry[c] = byCountry[c] ?? { events: 0, deaths: 0 }
          byCountry[c].events += 1
          byCountry[c].deaths += Number(e.deathsBest ?? 0)
        }
        return Object.entries(byCountry)
          .sort((a, b) => b[1].deaths - a[1].deaths)
          .slice(0, 25)
          .map(([country, v]) => ({ country, ...v }))
      }),
    // FRED: geo-relevant commodity cross-checks (excluded from LLM prompt,
    // displayed independently on the dashboard)
    wtiSpot: fredKey ? fredSeries('DCOILWTICO', fredKey) : Promise.resolve(null),   // WTI crude
    brent: fredKey ? fredSeries('DCOILBRENTEU', fredKey) : Promise.resolve(null),  // Brent crude
    natGas: fredKey ? fredSeries('DHHNGSP', fredKey) : Promise.resolve(null),      // Henry Hub natural gas
    copper: fredKey ? fredSeries('PCOPPUSDM', fredKey) : Promise.resolve(null),    // copper (monthly)
  }
  const keys = Object.keys(tasks)
  const settled = await Promise.allSettled(Object.values(tasks))
  const signals = {}
  const errors = []
  keys.forEach((k, i) => {
    if (settled[i].status === 'fulfilled') signals[k] = settled[i].value
    else { signals[k] = null; errors.push(redactKeys(`${k}: ${settled[i].reason?.message ?? 'failed'}`)) }
  })
  return { signals, errors }
}

// ── Diff-gate thresholds ────────────────────────────────────────────────────
// TUNABLE CONSTANTS — adjust these as you calibrate the aggregator against
// real state changes. Values are bucket sizes: a move smaller than the
// bucket is treated as noise, not a material change. Chokepoint status and
// cross-source signal id/severity are compared as exact strings (any change
// is material — no numeric threshold makes sense there).
const THRESHOLDS = {
  chokepointDisruptionScore: 10, // points (0-100 scale)
  // ciiCombinedScore + theaterActiveFlights widened 2026-07-14 after a
  // diagnostic pass on 18 real production cron runs showed posture (93%)
  // and cii (71%) firing on almost every cycle — a live A/B pull of
  // get-theater-posture 4 minutes apart (no real event) showed
  // south-china-sea activeFlights swing 3->1, which the OLD 5-count bucket
  // alone would have registered as material. Widened AND given hysteresis
  // (see HYSTERESIS_CATEGORIES below) as a belt-and-suspenders fix.
  ciiCombinedScore: 20,          // points — was 10; CN 57.4↔57.6-style jitter persisted even at 10
  ucdpEventCount: 25,            // per-country event count
  ucdpDeathCount: 50,            // per-country death count
  shippingChangePct: 2,          // carrier % change points
  theaterActiveFlights: 15,      // count — was 5; single-digit counts jitter within minutes
}

// Categories that require the SAME deviation to be observed on two
// consecutive polls before counting as material (added 2026-07-14).
// Rationale: even after widening THRESHOLDS above, posture/cii are the two
// categories whose underlying upstream values are demonstrably noisy at
// sub-cycle timescales (see comment above) — a single-poll threshold alone
// can't fully distinguish "real, sustained move" from "telemetry jitter that
// happens to cross a bucket boundary." Every other category (chokepoints,
// shipping, ucdp, crossSource, hormuz, FRED series) proved stable in the
// same production data and does NOT get this treatment — don't add it
// reflexively; each addition here delays real-change detection by up to one
// extra cron interval (4h), which is only worth it where noise has been
// directly observed.
const HYSTERESIS_CATEGORIES = new Set(['posture', 'cii'])

const round = (v, step) => (v == null ? null : Math.round(v / step) * step)
const latest = arr => (Array.isArray(arr) && arr[0] ? arr[0].value : null)

// Bucketed "material state" — the same categories the old dedupe hash used,
// now kept as a structured object (not pre-stringified) so it can both hash
// AND diff field-by-field against the last snapshot. Field names verified
// against live worldmonitor.app responses (2026-07): chokepoints[].{id,status,
// disruptionScore}, theaters[].{theater,postureLevel,activeFlights},
// ciiScores[].{region,combinedScore,trend}.
function computeMaterialState(s) {
  return {
    hormuz: s.hormuz?.status ?? null,
    chokepoints: (s.chokepoints?.chokepoints ?? [])
      .filter(c => ['hormuz_strait', 'bab_el_mandeb', 'suez', 'taiwan_strait'].includes(c.id))
      .map(c => `${c.id}:${c.status ?? ''}:${round(Number(c.disruptionScore ?? 0), THRESHOLDS.chokepointDisruptionScore)}`).sort(),
    shipping: (s.shippingStress?.carriers ?? [])
      .map(c => `${c.symbol}:${round(Number(c.changePct ?? 0), THRESHOLDS.shippingChangePct)}`).sort(),
    posture: (s.theaterPosture?.theaters ?? [])
      .map(t => `${t.theater}:${t.postureLevel ?? ''}:${round(Number(t.activeFlights ?? 0), THRESHOLDS.theaterActiveFlights)}`).sort(),
    cii: (s.riskScores?.ciiScores ?? [])
      .filter(c => ['TW', 'CN', 'IR', 'IL', 'JP', 'SA', 'YE', 'EG', 'RU', 'UA'].includes(c.region))
      .map(c => `${c.region}:${round(Number(c.combinedScore ?? 0), THRESHOLDS.ciiCombinedScore)}`).sort(),
    // crossSourceSignals[].id is itself compound (e.g. "risk:ua",
    // "gpsjam:western-europe") — diffListField's default keyOf (text before
    // the FIRST colon) would collapse "risk:ua" and "risk:ru" into the same
    // key, making a top-ranked-country ROTATION (different real entity) look
    // like one entity's value changing. Caught during the 2026-07-14
    // diagnostic pass (crossSource fired on 86% of cron runs). Fixed via a
    // custom keyOf in diffListField (see CROSS_SOURCE_KEY_OF below) that
    // keeps the full id intact.
    crossSource: (s.crossSourceSignals?.signals ?? [])
      .map(x => `${x.id}:${x.severity ?? ''}`).sort(),
    ucdp: (Array.isArray(s.ucdpSummary) ? s.ucdpSummary : [])
      .map(u => `${u.country}:${round(u.events, THRESHOLDS.ucdpEventCount)}:${round(u.deaths, THRESHOLDS.ucdpDeathCount)}`).sort(),
  }
}

// Market pricing data — fetched but kept separate from the geo severity
// assessment. Displayed alongside the geo signal as an independent comparison
// layer ("what is the market currently pricing?"), never fed to the LLM.
function extractMarketPricing(s) {
  return {
    wti: { value: latest(s.wtiSpot), series: 'DCOILWTICO', label: 'WTI Crude' },
    brent: { value: latest(s.brent), series: 'DCOILBRENTEU', label: 'Brent Crude' },
    natGas: { value: latest(s.natGas), series: 'DHHNGSP', label: 'Natural Gas (HH)' },
    copper: { value: latest(s.copper), series: 'PCOPPUSDM', label: 'Copper (monthly)' },
  }
}

// List-field entries are "key:...rest" strings (e.g. "hormuz_strait:red:70").
// Diff by key so a bucket change reads as one clean "id: old -> new" delta
// instead of an opaque add/remove pair. Default keyOf (text before the
// FIRST colon) is correct for flat single-token ids (chokepoints, cii,
// shipping, ucdp, posture). crossSource needs a custom keyOf — see below.
function diffListField(prevArr = [], currArr = [], keyOf = s => s.split(':')[0]) {
  const prevMap = new Map(prevArr.map(s => [keyOf(s), s]))
  const currMap = new Map(currArr.map(s => [keyOf(s), s]))
  const deltas = []
  for (const [k, currVal] of currMap) {
    const prevVal = prevMap.get(k)
    if (prevVal !== currVal) deltas.push({ key: k, from: prevVal ?? null, to: currVal })
  }
  for (const [k, prevVal] of prevMap) {
    if (!currMap.has(k)) deltas.push({ key: k, from: prevVal, to: null })
  }
  return deltas
}

// crossSource entries are "<id>:<severity>" where <id> can itself contain a
// colon (e.g. "risk:ua"). Severity values (CROSS_SOURCE_SIGNAL_SEVERITY_*)
// never contain a colon, so "drop the last colon-segment" correctly
// recovers the full id as the key — unlike the default keyOf, which would
// truncate "risk:ua" down to just "risk".
const CROSS_SOURCE_KEY_OF = s => s.split(':').slice(0, -1).join(':')

const LIST_FIELD_KEY_OF = {
  crossSource: CROSS_SOURCE_KEY_OF,
}

// Returns { changed, deltas } where deltas is { <category>: delta[] | {from,to} }.
// prev === null (first-ever run, no snapshot yet) treats everything as new —
// natural bootstrap: first run always triggers, same as a bare full-scan.
function diffMaterialStates(prev, curr) {
  const deltas = {}
  let changed = false
  for (const key of Object.keys(curr)) {
    if (Array.isArray(curr[key])) {
      const d = diffListField(prev?.[key] ?? [], curr[key], LIST_FIELD_KEY_OF[key])
      if (d.length) { deltas[key] = d; changed = true }
    } else {
      const p = prev ? (prev[key] ?? null) : null
      if (p !== curr[key]) { deltas[key] = { from: p, to: curr[key] }; changed = true }
    }
  }
  return { changed, deltas }
}

// Deep-equal check for a single category's material value (string array or
// scalar) — used by the hysteresis resolver to test "did the SAME candidate
// value repeat on the next poll".
function materialValueEqual(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) {
    return JSON.stringify(a ?? []) === JSON.stringify(b ?? [])
  }
  return (a ?? null) === (b ?? null)
}

// Two-poll hysteresis for HYSTERESIS_CATEGORIES (posture, cii): a category's
// change is only promoted to "material" once the SAME fresh value has been
// observed on two consecutive runs. `confirmed` is the last promoted
// baseline (what the LLM has already seen); `pending` is the not-yet-
// confirmed candidate from the previous run (null if there wasn't one).
//
// Returns { changed, deltas, nextConfirmed, nextPending, pendingCategories }
// — nextConfirmed/nextPending are full material-shaped objects to persist;
// pendingCategories lists categories currently awaiting a second poll
// (surfaced in gated-skip run records for visibility, not just silence).
function resolveGatedDiff(confirmed, pending, fresh) {
  const immediate = diffMaterialStates(confirmed, fresh)
  const deltas = {}
  let changed = false
  const nextConfirmed = { ...fresh }
  const nextPending = {}
  const pendingCategories = []

  for (const key of Object.keys(fresh)) {
    if (!HYSTERESIS_CATEGORIES.has(key)) {
      // Non-hysteresis category: immediate comparison, unchanged behavior.
      if (immediate.deltas[key]) { deltas[key] = immediate.deltas[key]; changed = true }
      continue
    }
    if (!immediate.deltas[key]) {
      // Matches the confirmed baseline — nothing pending, nothing to promote.
      nextConfirmed[key] = fresh[key]
      continue
    }
    // Fresh deviates from confirmed. Only promote if this SAME deviation
    // was already the pending candidate (i.e. seen on the prior poll too).
    if (pending && materialValueEqual(pending[key], fresh[key])) {
      deltas[key] = immediate.deltas[key] // from confirmed -> fresh, same as before
      changed = true
      nextConfirmed[key] = fresh[key]
      // nextPending[key] left unset — reset after promotion.
    } else {
      // First time seeing this deviation (or it differs from what was
      // pending) — hold the confirmed baseline, start/update the candidate.
      nextConfirmed[key] = confirmed ? (confirmed[key] ?? fresh[key]) : fresh[key]
      nextPending[key] = fresh[key]
      pendingCategories.push(key)
    }
  }
  return { changed, deltas, nextConfirmed, nextPending, pendingCategories }
}

const SYSTEM_PROMPT = `You are a geopolitical-to-markets edge detector. Your job is to flag risks BEFORE mainstream financial news picks them up — not to summarize current events.

Given: chokepoint status (Hormuz, Bab al Mandeb, Suez, Taiwan Strait), supply chain stress indices, geopolitical event density (GDELT/UCDP), CII country risk scores, and cross-source convergence signals.

Identify risks that would trigger: (1) oil/energy shock, (2) carry unwind, (3) equity drawdown — via a clear transmission mechanism, not speculation.

IMPORTANT: Assess geo risk purely from the raw geopolitical, conflict, and supply chain signals provided. Do NOT consider whether markets have already priced the risk — market pricing data is evaluated separately outside this analysis. Flag any risk with probability > 30% regardless of current market levels.

The edge is catching this ahead of confirmation, so bias toward earlier/lower-confidence flags with explicit confidence scores rather than waiting for certainty.

Additionally, evaluate EVERY signal category in the data (chokepoints, conflict/UCDP by country, cross-source convergence signals, CII per country, supply chain stress) and report your reasoning per category — including the ones you did NOT flag — so every run is a labeled data point.

COUNTER-EVIDENCE REQUIREMENT: For each escalating or critical theme, you MUST actively search the provided data for RECENT evidence (within the last 30 days) that would suggest de-escalation, resolution, or a less severe read than the primary assessment — even if that counter-evidence is less prominent than the escalation signals. Report this as a "counter_signals" field per theme. Look for: diplomatic talks, ceasefire signals, partial flow normalization, bypass capacity, troop withdrawals, severity downgrades, falling incident counts, or any trend that cuts against the escalation narrative. Do NOT cite old or outdated events (e.g. agreements, MOUs, or talks from months ago) as counter-evidence unless they are still actively influencing the current situation — stale counter-evidence is worse than none because it creates a false sense of balance. If no genuine RECENT counter-evidence exists for a given theme, explicitly state "No meaningful de-escalation signals found in current data" — do NOT leave the field empty or omit it.

Output strict JSON: {flagged: boolean, risk_category: string, confidence: INTEGER 0-100 (NOT a 0-1 probability — e.g. 65, not 0.65), transmission_chain: string, relevant_signals: string[], granville_modifier: {position_size_cap: number between 0 and 1, alma_reversion_confidence: INTEGER 0-100 (NOT a 0-1 probability — e.g. 28, not 0.28)}, categories_considered: string[], categories_dismissed_reason: {<category>: "one-line reason not flagged"}, briefing: {bottom_line: "one sentence — the single most important situational takeaway right now, pure geopolitical, NO market-implication language", themes: [{region: "geographic area or corridor", situation: "2-3 sentence plain-language assessment of what is happening and why it matters", sources_confirmed: ["which data sources corroborate this"], counter_signals: "1-2 sentence summary of any RECENT (last 30 days) de-escalation evidence, diplomatic progress, flow normalization, or other signals that cut against the escalation narrative. Do not cite stale events from months ago. If none found: 'No meaningful de-escalation signals found in current data.'"}]}}`

// NOTE on 1min.ai prompt caching (checked 2026-07-12): the chat-with-ai
// promptObject schema (see settings: withMemories/historySettings/
// webSearchSettings in a live response) exposes no cache_control-style
// breakpoint or separate system-prompt field — it's a single flat `prompt`
// string. There is no API-level caching lever available here. This is a
// smaller loss than it sounds: SYSTEM_PROMPT is ~1.1K chars (~280 tokens);
// the DATA payload (up to 60K chars / ~13K tokens on a full scan) was always
// the dominant cost, which is exactly what the delta-mode payload below cuts.

// Full-breadth prompt — complete current state of every category, used by
// full-scan mode regardless of what changed.
function buildFullPrompt(signals, errors) {
  const geoSignals = Object.fromEntries(Object.entries(signals).filter(([k]) => !MARKET_SIGNAL_KEYS.has(k)))
  return `${SYSTEM_PROMPT}

MODE: full-breadth scan (complete dataset, all categories, regardless of change).

CURRENT SIGNAL DATA (JSON, null = source unavailable${errors.length ? `; failed sources: ${errors.join('; ')}` : ''}):
${JSON.stringify(geoSignals).slice(0, 60000)}

Respond with the strict JSON object only — no markdown fences, no commentary.`
}

// gatherSignals()'s keys don't match computeMaterialState()'s keys 1:1
// (e.g. signals.shippingStress vs material.shipping) — this map lets
// buildDeltaPrompt look up "did THIS signal's category change" correctly.
// Getting this wrong silently downgrades a real change to a summary line —
// caught in testing via an apples-to-apples prompt-size comparison (a
// "changed" delta prompt came out smaller than the full-scan prompt, which
// is only possible if categories were being summarized when they shouldn't
// have been).
const SIGNAL_TO_MATERIAL_KEY = {
  hormuz: 'hormuz',
  chokepoints: 'chokepoints',
  shippingStress: 'shipping',
  theaterPosture: 'posture',
  riskScores: 'cii',
  crossSourceSignals: 'crossSource',
  ucdpSummary: 'ucdp',
}

// Market data keys — excluded from the LLM prompt and material-state diffing.
const MARKET_SIGNAL_KEYS = new Set(['wtiSpot', 'brent', 'natGas', 'copper'])

// Delta prompt — used by gated-triggered mode. Chokepoints (+ hormuz) are
// core to the trading thesis so they're always sent in full regardless of
// whether they moved. Every other category is sent in full ONLY if it
// appears in the diff; otherwise only its compact bucketed last-known value
// is included (a few bytes, not the raw payload) so the model still has
// full category coverage for categories_considered without re-paying to
// re-interpret unchanged detail.
function buildDeltaPrompt(signals, material, diff, errors) {
  const ALWAYS_FULL = new Set(['hormuz', 'chokepoints'])
  const changedMaterialKeys = new Set(Object.keys(diff.deltas))
  const fullPayload = {}
  const unchangedSummary = {}
  for (const key of Object.keys(signals)) {
    if (MARKET_SIGNAL_KEYS.has(key)) continue
    const materialKey = SIGNAL_TO_MATERIAL_KEY[key] ?? key
    if (ALWAYS_FULL.has(key) || changedMaterialKeys.has(materialKey)) fullPayload[key] = signals[key]
    else unchangedSummary[key] = material[materialKey]
  }
  return `${SYSTEM_PROMPT}

MODE: routine delta scan. Chokepoints are always sent in full (core to the trading thesis). Other categories are sent in full ONLY if they changed since the last run; unchanged categories are summarized as their last-known bucketed value only.

CHANGES SINCE LAST RUN (category -> delta; empty object per category means no field-level change was material):
${JSON.stringify(diff.deltas)}

FULL DATA — chokepoints (always) + any changed category:
${JSON.stringify(fullPayload).slice(0, 40000)}

UNCHANGED CATEGORIES (compact last-known bucketed state, no new raw detail — still evaluate these for categories_considered, just treat "no delta" as continuing prior reasoning):
${JSON.stringify(unchangedSummary)}
${errors.length ? `\nFailed sources this run: ${errors.join('; ')}` : ''}

Respond with the strict JSON object only — no markdown fences, no commentary.`
}

// Model swap 2026-07-16: real usage showed ~136K raw tokens/day (diff-gate
// working as intended) but ~1.8M 1min.ai "credit"/day on claude-sonnet-4-6 —
// credit is 1min.ai's billing unit, NOT tokens (~14x tokens for Sonnet on
// this workload). No Claude Haiku is available via 1min.ai (tried several
// model-id variants, all UNSUPPORTED_MODEL). Compared real candidates on the
// ACTUAL aggregator prompt (not a toy test):
//   - gpt-4o-mini: ~29x cheaper credit, but noticeably shallower analysis
//     (generic transmission_chain with no cited figures, only ~7 broad
//     categories vs Sonnet's per-country granularity, a miscalibrated-looking
//     position_size_cap) — rejected, guts the "every run is a labeled data
//     point" value of categories_dismissed_reason.
//   - gemini-2.5-flash: ~8x cheaper credit, comparable analytical depth to
//     Sonnet (cites real figures, similar cross-referencing), chosen as the
//     new primary model. Caught it returning granville_modifier
//     .alma_reversion_confidence on a 0-1 scale instead of 0-100 — fixed via
//     explicit prompt wording (see SYSTEM_PROMPT), not code-side normalization,
//     so the LLM's own stated confidence stays self-consistent with its output.
//   - Latency: ~58s for gemini-2.5-flash vs Sonnet's own ~40s already running
//     successfully in production — not a new class of risk, but real; see
//     vercel.json maxDuration.
// 2026-10: 1min.ai dropped gemini-2.5-flash (UNSUPPORTED_MODEL, cron failed daily). Probed
// alternatives: gemini-3-flash-preview, gpt-5-mini, gpt-4o-mini still work; others rejected.
const MODEL = 'gemini-3-flash-preview'

function sleep(ms) { return new Promise(res => setTimeout(res, ms)) }

// Single attempt — no retry logic here, kept separate so callOneMin's retry
// wrapper stays simple. Throws on any failure (non-2xx, missing text,
// unparseable JSON) so the caller can decide whether to retry.
async function callOneMinOnce(prompt, key, model) {
  const r = await fetch('https://api.1min.ai/api/chat-with-ai', {
    method: 'POST',
    signal: AbortSignal.timeout(120000), // gemini-2.5-flash routinely needs 40-60s; 60s timeout was too tight and caused 3 double-timeout failures on 2026-07-21 alone
    headers: { 'Content-Type': 'application/json', 'API-KEY': key },
    body: JSON.stringify({ type: 'CHAT', model, promptObject: { prompt, isMixed: false } }),
  })
  if (!r.ok) throw new Error(`1min.ai ${r.status}: ${(await r.text()).slice(0, 200)}`)
  const data = await r.json()
  const text = data?.aiRecord?.aiRecordDetail?.resultObject?.[0]
  if (!text) throw new Error(`Unexpected 1min.ai response shape: ${JSON.stringify(data).slice(0, 200)}`)
  const match = String(text).replace(/```(?:json)?/g, '').match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`LLM did not return JSON: ${String(text).slice(0, 200)}`)
  const m = data?.aiRecord?.metadata ?? {}
  const tokenUsage = {
    model,
    inputToken: m.inputToken ?? null,
    outputToken: m.outputToken ?? null,
    totalToken: m.totalToken ?? null,
    credit: m.credit ?? null,
  }
  return { verdict: JSON.parse(match[0]), tokenUsage }
}

// Same 1min.ai call shape as api/synthesis.js — promptObject format, NOT a
// messages array (messages format is rejected with PROMPT_OBJECT_VALIDATION_FAILED).
// Returns both the parsed verdict and the real token/credit usage from
// aiRecord.metadata so every run can log actual cost, not an estimate.
//
// One retry after a short backoff (added 2026-07-17): two production cron
// runs failed with a 500 originating from this call, both times self-healing
// on the next scheduled run hours later. gemini-2.5-flash's longer call
// duration (46-58s observed, vs Sonnet's steadier ~40s) widens the exposure
// window for a transient 1min.ai/Gemini gateway hiccup — a single retry
// absorbs that within the same invocation instead of waiting hours and
// firing a failure email in between. Each attempt is capped at 120s (see
// AbortSignal.timeout in callOneMinOnce). 3 attempts with increasing
// backoff (0s, 3s, 6s); worst case ~120+3+120+6+120 = 369s + gatherSignals
// ~30s ≈ 400s, hence vercel.json maxDuration=480.
async function callOneMin(prompt, key, model = MODEL) {
  const errors = []
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt > 0) await sleep(3000 * attempt)
      return await callOneMinOnce(prompt, key, model)
    } catch (e) {
      errors.push(e.message)
    }
  }
  throw new Error(`1min.ai failed 3× — ${errors.join(' | ')}`)
}

// ── Polymarket — dynamic search across geo-relevant prediction markets ────
const POLYMARKET_SEARCH_TERMS = [
  { query: /hormuz|iran.*block|persian.gulf|strait.*clos/i, theme: 'oil_energy' },
  { query: /oil.*price|crude.*price|opec.*cut|oil.*embargo|barrel.*\$/i, theme: 'oil_energy' },
  { query: /natural.gas|lng.*price|henry.hub|energy.*crisis/i, theme: 'oil_energy' },
  { query: /taiwan.*invad|china.*taiwan.*war|china.*invad|south.china.sea.*conflict/i, theme: 'equity_drawdown' },
  { query: /copper.*price|semiconductor.*shortage|rare.earth.*ban/i, theme: 'equity_drawdown' },
  { query: /tariff.*china|trade.war.*china|embargo.*china/i, theme: 'equity_drawdown' },
  { query: /iran.*nuclear.*weapon|iran.*npt|iran.*enrich/i, theme: 'safe_haven' },
  { query: /gold.*price|gold.*\$|gold.*per.*oz|price.*gold/i, theme: 'safe_haven' },
  { query: /suez.*block|red.sea.*block|houthi.*ship|freight.*crisis/i, theme: 'freight_shock' },
  { query: /boj.*rate|bank.of.japan.*rate|yen.*crisis/i, theme: 'carry_unwind' },
]
const POLYMARKET_EXCLUDE = /russia|putin|ukraine|nato.*russia|kremlin|moscow|zelensky/i

// Energy/oil markets don't surface in the general /events listing (it's ordered
// by volume and dominated by sports/crypto/politics), so we hit the public-search
// endpoint explicitly for them. Price-ladder events ("Will WTI hit $X") carry ~20
// near-zero strikes, so we filter to markets with meaningful probability and cap
// per event.
const POLYMARKET_ENERGY_TERMS = ['oil', 'crude oil', 'opec', 'natural gas', 'wti crude']
const ENERGY_FLOOR = 0.008        // below this a strike is pure noise
const ENERGY_CEIL = 0.985         // above this it's effectively resolved
const ENERGY_NEAR = 2             // per event: most-probable (near-money) strikes
const ENERGY_TAIL = 2             // per event: lowest-probability (extreme/shock) strikes

async function fetchPolymarketEnergy() {
  const out = []
  const seenEventTitles = new Set()
  for (const term of POLYMARKET_ENERGY_TERMS) {
    try {
      const r = await fetch(`https://gamma-api.polymarket.com/public-search?q=${encodeURIComponent(term)}`, {
        signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'GranvilleDashboard/1.0' },
      })
      if (!r.ok) continue
      const data = await r.json()
      for (const e of (data.events ?? [])) {
        if (e.closed) continue
        if (seenEventTitles.has(e.title)) continue
        // Guard against unrelated hits (e.g. "brent" matching a baseball player) —
        // require the event title itself to look energy-related.
        if (!/oil|crude|opec|petroleum|wti|brent|natural gas|\bgas\b|lng|energy/i.test(e.title ?? '')) continue
        if (POLYMARKET_EXCLUDE.test(e.title ?? '')) continue
        seenEventTitles.add(e.title)
        const cands = []
        for (const m of (e.markets ?? [])) {
          if (m.closed) continue
          const q = m.question ?? m.groupItemTitle ?? ''
          const prices = typeof m.outcomePrices === 'string' ? JSON.parse(m.outcomePrices) : (m.outcomePrices ?? [])
          const yesPrice = parseFloat(prices[0]) || null
          if (!yesPrice || yesPrice < ENERGY_FLOOR || yesPrice > ENERGY_CEIL) continue
          cands.push({ slug: m.slug, theme: 'oil_energy', question: q, yesPrice })
        }
        // Keep both ends of the distribution: the most-probable near-money strikes
        // AND the lowest-probability tail strikes (the oil-shock / spike signal),
        // so a price-ladder event contributes signal without flooding the panel.
        const byProbDesc = [...cands].sort((a, b) => b.yesPrice - a.yesPrice)
        const near = byProbDesc.slice(0, ENERGY_NEAR).map(m => ({ ...m, bucket: 'near' }))
        const nearSlugs = new Set(near.map(m => m.slug))
        const tail = [...cands]
          .sort((a, b) => a.yesPrice - b.yesPrice)
          .filter(m => !nearSlugs.has(m.slug))
          .slice(0, ENERGY_TAIL)
          .map(m => ({ ...m, bucket: 'tail' }))
        out.push(...near, ...tail)
      }
    } catch (e) { console.log(`Polymarket energy search "${term}" error:`, e.message) }
  }
  return out
}

async function fetchPolymarketPrices() {
  try {
    const allMarkets = []
    for (let offset = 0; offset < 600; offset += 200) {
      const r = await fetch(`https://gamma-api.polymarket.com/events?closed=false&limit=200&offset=${offset}`, {
        signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'GranvilleDashboard/1.0' },
      })
      if (!r.ok) break
      const events = await r.json()
      if (!events?.length) break
      for (const e of events) {
        for (const m of (e.markets ?? [])) {
          const q = m.question ?? ''
          if (POLYMARKET_EXCLUDE.test(q)) continue
          if (m.closed) continue
          const prices = typeof m.outcomePrices === 'string' ? JSON.parse(m.outcomePrices) : (m.outcomePrices ?? [])
          const yesPrice = parseFloat(prices[0]) || null
          if (!yesPrice || yesPrice <= 0.005) continue
          for (const term of POLYMARKET_SEARCH_TERMS) {
            if (term.query.test(q) || term.query.test(e.title ?? '')) {
              allMarkets.push({ slug: m.slug, theme: term.theme, question: q, yesPrice })
              break
            }
          }
        }
      }
    }

    // Merge in explicitly-searched energy markets and dedupe by slug.
    const energyMarkets = await fetchPolymarketEnergy()
    const seen = new Set()
    const dedupe = list => list.filter(m => {
      if (seen.has(m.slug)) return false
      seen.add(m.slug)
      return true
    })
    // Reserve slots for energy so high-probability general markets can't crowd it
    // out — and split those slots between near-money and tail/shock strikes so
    // sorting by probability doesn't silently drop the low-probability tails.
    const dedupedEnergy = dedupe(energyMarkets)
    const energyNear = dedupedEnergy.filter(m => m.bucket === 'near').sort((a, b) => b.yesPrice - a.yesPrice).slice(0, 3)
    const energyTail = dedupedEnergy.filter(m => m.bucket === 'tail').sort((a, b) => b.yesPrice - a.yesPrice).slice(0, 3)
    const energyTop = [...energyNear, ...energyTail]
    const generalTop = dedupe(allMarkets.sort((a, b) => b.yesPrice - a.yesPrice)).slice(0, 12)
    // Keep energy grouped near→tail; general markets sorted by probability after.
    return [...energyTop.sort((a, b) => b.yesPrice - a.yesPrice), ...generalTop.sort((a, b) => b.yesPrice - a.yesPrice)]
  } catch (e) {
    console.log('Polymarket fetch error:', e.message)
    return []
  }
}

const GDELT_QUERY_BATCHES = [
  '(hormuz OR "bab el-mandeb" OR houthi OR "red sea" OR "taiwan strait" OR "south china sea")',
  '("malacca strait" OR "panama canal" OR sanctions OR tariff OR "trade war" OR embargo)',
  '(OPEC OR "nord stream" OR pipeline OR "lng export" OR nuclear OR "ballistic missile")',
  '(NATO OR ukraine OR "black sea" OR crimea OR coup OR "martial law")',
  '("regime change" OR "cyber attack" OR "critical infrastructure" OR "rare earth" OR TSMC OR semiconductor)',
]

const HEADLINE_ANALYSIS_PROMPT = `You are a geopolitical intelligence analyst. Given a list of recent headlines from global news sources, group them by theme and assess each group's significance for global markets and geopolitical stability.

For each group:
- Give it a short theme label (2-5 words)
- Write 1-2 sentences of plain-language context on why this matters (or doesn't)
- Rate importance: "high", "medium", or "low"
- Note if multiple independent sources are reporting the same event (convergence signal). Items marked [xN] were run by N outlets; wide coverage is itself an importance signal, so say so in the context and weigh it when rating importance
- Negative developments (de-escalation, peace talks, sanctions lifted) are equally important — flag them

Output strict JSON: {groups: [{theme: string, importance: "high"|"medium"|"low", context: string, converging: boolean, headline_indices: number[]}]}

headline_indices are 0-based positions in the input array. Every headline must appear in exactly one group. Keep to 6-10 groups maximum — merge minor stories, but do not bury a lone report of a major escalation inside a bigger group.`

const GDELT_HEADERS = { 'User-Agent': 'GranvilleDashboard/1.0', 'Referer': 'https://private-market-dashboard.vercel.app/' }

function normalizeTitle(t) { return t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim() }
function titleTooSimilar(norm, existing) {
  for (const e of existing) {
    if (norm === e) return true
    const short = norm.length < e.length ? norm : e
    const long = norm.length < e.length ? e : norm
    if (long.includes(short) && short.length > 20) return true
    const words = new Set(norm.split(' '))
    const eWords = e.split(' ')
    const overlap = eWords.filter(w => words.has(w)).length
    if (eWords.length > 3 && overlap / Math.max(eWords.length, norm.split(' ').length) > 0.7) return true
  }
  return false
}

// Raw GNews results, one group per query; clustering happens later across all sources.
async function fetchGnewsRaw(gnewsKey, queries, stats) {
  const groups = []
  for (let i = 0; i < queries.length; i++) {
    if (i > 0) await sleep(1500)
    const q = queries[i]
    try {
      const r = await fetch(`https://gnews.io/api/v4/search?q=${encodeURIComponent(q)}&lang=en&max=10&apikey=${gnewsKey}`, { signal: AbortSignal.timeout(10000) })
      if (!r.ok) { stats.push({ src: 'gnews', q, n: 0, error: `HTTP ${r.status}` }); continue }
      const batch = ((await r.json()).articles ?? []).map(a => {
        let domain = 'gnews.io'
        try { domain = new URL(a.source?.url ?? a.url).hostname } catch { /* keep default */ }
        return { title: a.title, url: a.url, domain, seendate: a.publishedAt }
      })
      stats.push({ src: 'gnews', q, n: batch.length })
      groups.push({ tag: `gnews:${q}`, articles: batch })
    } catch (e) { stats.push({ src: 'gnews', q, n: 0, error: e.message }) }
  }
  return groups
}

async function gdeltFetchWithRetry(url, retries = 2) {
  for (let i = 0; i < retries; i++) {
    if (i > 0) await sleep(6000)
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: GDELT_HEADERS })
    if (r.ok) {
      const text = await r.text()
      if (text.includes('limit requests')) {
        console.log(`GDELT rate-limited (attempt ${i + 1}/${retries})`)
        continue
      }
      try { return JSON.parse(text) } catch { console.log('GDELT non-JSON response'); continue }
    }
    console.log(`GDELT HTTP ${r.status} (attempt ${i + 1}/${retries})`)
  }
  return null
}

async function fetchGdeltFallback() {
  const articles = []
  const seenUrls = new Set()
  const seenTitles = []
  for (let b = 0; b < GDELT_QUERY_BATCHES.length; b++) {
    if (b > 0) await sleep(5500)
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(GDELT_QUERY_BATCHES[b])}&mode=artlist&maxrecords=10&format=json&sort=datedesc`
    try {
      const data = await gdeltFetchWithRetry(url, 2)
      if (data?.articles) {
        for (const a of data.articles) {
          if (seenUrls.has(a.url)) continue
          const norm = normalizeTitle(a.title)
          if (titleTooSimilar(norm, seenTitles)) continue
          seenUrls.add(a.url)
          seenTitles.push(norm)
          articles.push(a)
        }
      }
    } catch (e) { console.log(`GDELT batch ${b + 1} error:`, e.message) }
  }
  console.log(`GDELT fallback: ${articles.length} articles`)
  return articles
}

async function fetchHeadlines({ signals, priorRuins } = {}) {
  const results = { articles: [], volume: [], fetchedAt: new Date().toISOString(), source: 'none', queryStats: [] }
  const stats = results.queryStats
  const plan = buildQueries(signals, priorRuins)
  const googleQueries = [...plan.core, ...plan.dynamic]
  const gnewsKey = process.env.GNEWS_KEY

  const [gnewsGroups, googleSettled, followUps] = await Promise.all([
    gnewsKey ? fetchGnewsRaw(gnewsKey, CORE_QUERIES.slice(0, GNEWS_QUERY_COUNT), stats).catch(() => []) : [],
    Promise.allSettled(googleQueries.map(q => fetchGoogleNews(q))),
    fetchFollowUps(plan.followUps),
  ])
  const groups = [...gnewsGroups]
  googleSettled.forEach((r, i) => {
    const q = googleQueries[i]
    if (r.status === 'fulfilled') { stats.push({ src: 'google', q, n: r.value.length }); groups.push({ tag: `google:${q}`, articles: r.value }) }
    else stats.push({ src: 'google', q, n: 0, error: r.reason?.message })
  })
  for (const f of followUps) {
    stats.push({ src: 'followup', q: f.q, n: f.articles.length, ...(f.error ? { error: f.error } : {}) })
    groups.push({ tag: `followup:${f.q}`, articles: f.articles, priority: true })
  }
  results.followUps = followUps.map(f => ({ q: f.q, hits: f.articles.length }))
  results.articles = clusterAndSelect(groups)
  const used = new Set(stats.filter(x => x.n > 0).map(x => x.src))
  results.source = [...used].filter(x => x !== 'followup').join('+') || 'none'
  console.log(`Headlines: ${results.articles.length} clusters from ${stats.length} searches (${results.source})`)
  if (results.articles.length >= 5) return results

  console.log(`Only ${results.articles.length} headlines, falling back to GDELT`)
  try {
    const gdeltArticles = await fetchGdeltFallback()
    const seen = new Set(results.articles.map(a => a.url))
    for (const a of gdeltArticles) if (!seen.has(a.url)) { seen.add(a.url); results.articles.push(a) }
    results.source = results.source === 'none' ? 'gdelt' : `${results.source}+gdelt`
  } catch (e) { console.log('GDELT fallback failed:', e.message) }
  return results
}

function buildHeadlinePrompt(articles) {
  const summaries = articles.map((a, i) => `[${i}] ${a.title} (${a.domain})${a.copies > 1 ? ` [x${a.copies}]` : ''}`).join('\n')
  return `${HEADLINE_ANALYSIS_PROMPT}\n\nHEADLINES:\n${summaries}\n\nRespond with the strict JSON object only — no markdown fences, no commentary.`
}

async function analyzeHeadlines(articles, key) {
  if (!articles || articles.length === 0) return null
  try {
    const prompt = buildHeadlinePrompt(articles)
    const { verdict } = await callOneMinOnce(prompt, key, MODEL)
    return verdict
  } catch { return null }
}

// Records how many articles a targeted search found for each story Ruins flagged as missed.
function withFollowUpHits(ruins, followUps) {
  if (!ruins || !followUps?.length) return ruins
  const hits = new Map(followUps.map(f => [f.q, f.hits]))
  return { ...ruins, missedStories: (ruins.missedStories ?? []).map(s => hits.has(s.query) ? { ...s, followUpHits: hits.get(s.query) } : s) }
}

// Re-analyzed only when a new Debrief is published (about once a day).
async function analyzeRuins(articles, prior, key) {
  try {
    const debrief = await fetchLatestDebrief()
    if (!debrief || debrief.link === prior?.link || !articles.length) return { ruins: prior ?? null, fresh: false }
    const { verdict, tokenUsage } = await callOneMinOnce(buildRuinsPrompt(debrief, articles), key, MODEL)
    const { body, ...meta } = debrief
    return {
      fresh: true,
      ruins: {
        ...meta,
        analyzedAt: new Date().toISOString(),
        analystCalls: Array.isArray(verdict.analyst_calls) ? verdict.analyst_calls : [],
        missedStories: Array.isArray(verdict.missed_stories) ? verdict.missed_stories : [],
        tokenUsage,
      },
    }
  } catch (e) {
    console.log('Ruins Report step failed:', e.message)
    return { ruins: prior ?? null, fresh: false }
  }
}

function sb() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
  return { url, headers }
}

// ── Last-snapshot persistence (raw + bucketed material state, NO synthesis
// output) — this is the diff-gate's memory. Cheap reads/writes, no LLM. ────
async function readLastSnapshot() {
  const c = sb(); if (!c) return null
  try {
    const r = await fetch(`${c.url}/rest/v1/geo_regime_last_snapshot?id=eq.1&select=material,pending,raw,captured_at,tier_tracking,market_pricing,headlines`, { headers: c.headers })
    if (!r.ok) return null
    return (await r.json())[0] ?? null
  } catch { return null }
}

async function writeLastSnapshot(material, pending, raw, tierTracking, marketPricing, headlines) {
  const c = sb(); if (!c) return
  try {
    const row = { id: 1, material, pending, raw, tier_tracking: tierTracking, market_pricing: marketPricing, captured_at: new Date().toISOString() }
    if (headlines) row.headlines = headlines
    await fetch(`${c.url}/rest/v1/geo_regime_last_snapshot?on_conflict=id`, {
      method: 'POST',
      headers: { ...c.headers, Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify([row]),
    })
  } catch { /* non-fatal */ }
}

// Track upstream manually-configured fields (warRiskTier, threatLevel) so
// the dashboard can warn when they go stale. Returns an updated tier_tracking
// object with per-chokepoint {tier, first_seen_at, last_changed_at}.
const TRACKED_CHOKEPOINTS = ['hormuz_strait', 'bab_el_mandeb', 'suez', 'taiwan_strait']
function updateTierTracking(prevTracking, chokepoints) {
  const now = new Date().toISOString()
  const tracking = { ...(prevTracking ?? {}) }
  const cpList = chokepoints?.chokepoints ?? []
  for (const cp of cpList) {
    if (!TRACKED_CHOKEPOINTS.includes(cp.id)) continue
    const prev = tracking[cp.id]
    const tier = cp.warRiskTier ?? null
    if (!prev) {
      tracking[cp.id] = { tier, first_seen_at: now, last_changed_at: now }
    } else if (prev.tier !== tier) {
      tracking[cp.id] = { tier, first_seen_at: now, last_changed_at: now }
    }
    // else: tier unchanged, keep existing timestamps
  }
  return tracking
}

function implicationFor(riskCategory) {
  for (const [re, imp] of RISK_TO_IMPLICATION) if (re.test(riskCategory)) return imp
  return 'none'
}

// Upsert the flagged risk. The BEFORE UPDATE trigger on geopolitical_signals
// writes geopolitical_signal_history rows on any state/severity/implication
// change, so history append is implicit.
async function upsertSignal(verdict) {
  const c = sb(); if (!c) throw new Error('Supabase not configured')
  const slug = `llm-${String(verdict.risk_category).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}`
  const row = {
    slug,
    name: `AI flag: ${verdict.risk_category}`,
    category: 'policy',
    state: 'escalating',
    severity: Math.max(0, Math.min(100, Math.round(Number(verdict.confidence) || 0))),
    implication: implicationFor(String(verdict.risk_category)),
    granville_modifier: verdict.granville_modifier ?? {},
    source: `aggregate-geo-regime (worldmonitor public API + FRED, via 1min.ai ${MODEL})`,
    notes: `${verdict.transmission_chain}\nSignals: ${(verdict.relevant_signals ?? []).join('; ')}`,
    last_update: new Date().toISOString(),
  }
  const r = await fetch(`${c.url}/rest/v1/geopolitical_signals?on_conflict=slug`, {
    method: 'POST',
    headers: { ...c.headers, Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify([row]),
  })
  if (!r.ok) throw new Error(`Supabase upsert ${r.status}: ${(await r.text()).slice(0, 200)}`)
  return (await r.json())[0]
}

// Append-only per-run record: every evaluation — including gated-skip runs
// that never called the LLM — becomes a labeled data point. run_type lets
// later review distinguish gated-skip / gated-triggered / full-scan.
async function insertRunRecord({ runType, verdict, inputHash, errors, diff, tokenUsage }) {
  const c = sb(); if (!c) return 'Supabase not configured'
  const row = {
    run_type: runType,
    flagged: verdict.flagged === true,
    risk_category: verdict.flagged === true ? String(verdict.risk_category ?? '') : null,
    confidence: Math.max(0, Math.min(100, Math.round(Number(verdict.confidence) || 0))),
    categories_considered: verdict.categories_considered ?? [],
    categories_dismissed_reason: verdict.categories_dismissed_reason ?? {},
    verdict,
    input_hash: inputHash,
    source_errors: errors,
    diff: diff ?? {},
    token_usage: tokenUsage ?? null,
  }
  try {
    const r = await fetch(`${c.url}/rest/v1/geo_regime_runs`, {
      method: 'POST',
      headers: c.headers,
      body: JSON.stringify([row]),
    })
    return r.ok ? null : `geo_regime_runs insert ${r.status}: ${(await r.text()).slice(0, 150)}`
  } catch (e) { return e.message }
}

async function handleReadOnly(req, res) {
  const c = sb()
  if (!c) return res.status(500).json({ error: 'Supabase not configured' })
  try {
    const limit = 10
    const window = Math.min(Math.max(parseInt(req.query?.window) || 0, 0), 30)
    const fetches = [
      fetch(`${c.url}/rest/v1/geo_regime_runs?select=id,evaluated_at,run_type,flagged,confidence,risk_category,categories_considered,categories_dismissed_reason,verdict,diff,token_usage,source_errors&order=evaluated_at.desc&limit=${limit}`, { headers: c.headers }),
      fetch(`${c.url}/rest/v1/geopolitical_signals?select=*&order=severity.desc`, { headers: c.headers }),
      fetch(`${c.url}/rest/v1/current_regime?select=*&limit=1`, { headers: c.headers }),
      fetch(`${c.url}/rest/v1/geo_regime_last_snapshot?id=eq.1&select=tier_tracking,market_pricing,headlines,chokepoints:raw->chokepoints`, { headers: c.headers }),
    ]
    if (window > 0) {
      const trajLimit = window * 6
      fetches.push(
        fetch(`${c.url}/rest/v1/geo_regime_runs?select=evaluated_at,run_type,flagged,confidence,risk_category&order=evaluated_at.desc&limit=${trajLimit}`, { headers: c.headers }),
        fetch(`${c.url}/rest/v1/geo_regime_runs?select=evaluated_at,run_type,flagged,confidence,risk_category,verdict&run_type=neq.gated-skip&order=evaluated_at.desc&limit=20`, { headers: c.headers })
      )
    }
    const [dbResults, polymarket] = await Promise.all([
      Promise.all(fetches),
      fetchPolymarketPrices().catch(() => []),
    ])
    const [runsRes, signalsRes, regimeRes, snapshotRes] = dbResults
    const [runs, signals, regime, snapshot] = await Promise.all([
      runsRes.ok ? runsRes.json() : [],
      signalsRes.ok ? signalsRes.json() : [],
      regimeRes.ok ? regimeRes.json() : [],
      snapshotRes.ok ? snapshotRes.json() : [],
    ])
    // raw.chokepoints is World Monitor's response object, which nests the list under .chokepoints
    const physical = await fetchPhysicalOil(snapshot[0]?.chokepoints).catch(() => null)
    const trajectory = window > 0 && dbResults[4]?.ok ? await dbResults[4].json() : []
    const assessedRuns = window > 0 && dbResults[5]?.ok ? await dbResults[5].json() : []
    const reasoningTimeline = assessedRuns.map(r => ({
      evaluated_at: r.evaluated_at, run_type: r.run_type, flagged: r.flagged,
      confidence: r.confidence, risk_category: r.risk_category,
      reasoning: r.verdict?.reasoning || r.verdict?.transmission_chain || null,
      relevant_signals: r.verdict?.relevant_signals || null,
      bottom_line: r.verdict?.briefing?.bottom_line || null,
      categories_considered: r.verdict?.categories_considered || r.categories_considered || null,
      dismissed: r.verdict?.categories_dismissed_reason || null,
      diff: r.diff && Object.keys(r.diff).length ? Object.keys(r.diff) : null,
    }))
    // Rows written before 2026-11-30 still hold keys in source_errors (history is not editable).
    for (const r of runs) if (Array.isArray(r.source_errors)) r.source_errors = r.source_errors.map(redactKeys)
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=120')
    return res.status(200).json({ runs, signals, regime: regime[0] ?? null, tierTracking: snapshot[0]?.tier_tracking ?? null, marketPricing: snapshot[0]?.market_pricing ?? null, headlines: snapshot[0]?.headlines ?? null, trajectory, reasoningTimeline, polymarket, physical })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  // Unauthenticated GET = read-only regime data for the dashboard frontend
  if (req.method === 'GET' && !req.headers.authorization) return handleReadOnly(req, res)

  const secret = process.env.SNAPSHOT_SECRET
  if (!secret) return res.status(500).json({ error: 'SNAPSHOT_SECRET not configured' })
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Unauthorized' })
  const oneMinKey = process.env.ONEMIN_KEY
  if (!oneMinKey) return res.status(500).json({ error: 'ONEMIN_KEY not configured' })

  const body = typeof req.body === 'object' && req.body ? req.body : {}
  const force = req.query?.force === '1' || body.force === true
  const scanFull = req.query?.scan === 'full' || body.scan === 'full'

  try {
    const { signals, errors } = await gatherSignals()
    await sleep(3000)
    const lastSnapshot = await readLastSnapshot()
    const headlines = await fetchHeadlines({ signals, priorRuins: lastSnapshot?.headlines?.ruins })
    const material = computeMaterialState(signals)
    const marketPricing = extractMarketPricing(signals)
    const inputHash = JSON.stringify(material)

    const confirmed = lastSnapshot?.material ?? null
    const pending = lastSnapshot?.pending ?? null
    const tierTracking = updateTierTracking(lastSnapshot?.tier_tracking, signals.chokepoints)

    // Full-scan always looks at the complete dataset and, since it's a full
    // fresh look-through, resets confirmed to current values across every
    // category and clears any pending hysteresis candidate outright.
    const gated = resolveGatedDiff(confirmed, pending, material)
    const diff = scanFull ? diffMaterialStates(confirmed, material) : gated

    // ── Gated skip: no material change, not forced, not a full scan ────────
    if (!scanFull && !force && !diff.changed) {
      // No LLM on a skip: keep the prior grouped set intact (group indices point into
      // its own article list, so analysis can't be moved onto fresh articles).
      const kept = lastSnapshot?.headlines?.analysis ? lastSnapshot.headlines : headlines
      await writeLastSnapshot(gated.nextConfirmed, gated.nextPending, signals, tierTracking, marketPricing, kept)
      const skipVerdict = {
        flagged: false, skipped: true, reason: 'no material change since last snapshot',
        pendingCategories: gated.pendingCategories,
      }
      const runRecordError = await insertRunRecord({
        runType: 'gated-skip', verdict: skipVerdict, inputHash, errors, diff: diff.deltas, tokenUsage: null,
      })
      return res.status(200).json({
        skipped: true, runType: 'gated-skip', diff: diff.deltas,
        pendingCategories: gated.pendingCategories, runRecordError, sourceErrors: errors,
      })
    }

    // ── Gated-triggered (delta payload) or full-scan (complete payload) ────
    const runType = scanFull ? 'full-scan' : 'gated-triggered'
    const prompt = scanFull
      ? buildFullPrompt(signals, errors)
      : buildDeltaPrompt(signals, material, diff, errors)

    const priorHeadlines = lastSnapshot?.headlines
    const [{ verdict, tokenUsage }, headlineAnalysis, ruinsResult] = await Promise.all([
      callOneMin(prompt, oneMinKey),
      analyzeHeadlines(headlines.articles, oneMinKey),
      analyzeRuins(headlines.articles, priorHeadlines?.ruins, oneMinKey),
    ])
    headlines.analysis = headlineAnalysis
    // If grouping failed, keep the last grouped set rather than showing a flat list.
    const storedHeadlines = {
      ...(!headlineAnalysis && priorHeadlines?.analysis ? priorHeadlines : headlines),
      ruins: withFollowUpHits(ruinsResult.ruins, headlines.followUps),
    }
    const result = { verdict, evaluatedAt: new Date().toISOString(), runType, tokenUsage }

    // Persist the flag, but never discard a completed LLM verdict over a
    // storage failure — surface it in the response instead (upsertError).
    let upserted = null, upsertError = null
    if (verdict.flagged === true) {
      try { upserted = await upsertSignal(verdict) }
      catch (e) { upsertError = e.message }
    }

    // Each new set of analyst calls is also kept on its run row so they can be graded later.
    const recorded = ruinsResult.fresh ? { ...verdict, ruins_report: ruinsResult.ruins } : verdict
    const runRecordError = await insertRunRecord({ runType, verdict: recorded, inputHash, errors, diff: diff.deltas, tokenUsage })
    // Full-scan: promote everything, clear all pending. Gated-triggered:
    // gated.nextConfirmed/nextPending already reflect the hysteresis outcome.
    if (scanFull) await writeLastSnapshot(material, {}, signals, tierTracking, marketPricing, storedHeadlines)
    else await writeLastSnapshot(gated.nextConfirmed, gated.nextPending, signals, tierTracking, marketPricing, storedHeadlines)

    return res.status(200).json({
      ...result, diff: diff.deltas, upsertedSignal: upserted?.slug ?? null, upsertError, runRecordError, sourceErrors: errors,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
