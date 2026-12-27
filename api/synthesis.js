// Persistent cache in Supabase (synthesis_cache, single row id=1) — survives
// serverless cold starts. Regenerate only when older than TTL or when the
// signal states change.
const CACHE_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours

async function cacheRead(id = 1) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  try {
    const r = await fetch(`${url}/rest/v1/synthesis_cache?id=eq.${id}&select=paragraph,input_hash,created_at`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    if (!r.ok) return null
    const rows = await r.json()
    return rows[0] ?? null
  } catch { return null }
}

async function cacheWrite(paragraph, inputHash, id = 1) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return
  try {
    await fetch(`${url}/rest/v1/synthesis_cache?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: key, Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify([{ id, paragraph, input_hash: inputHash, created_at: new Date().toISOString() }]),
    })
  } catch { /* cache write failure is non-fatal */ }
}

// Rewritten 2026-11-30 without Granville (user stopped using it). Input = buildSynthesisContext()
// in src/lib/synthesis.js: contagion engine states (private site only), overnight ES context, the front of the vol surface with its
// events and kinks, and the kink scorecard's next-session one-day vol reading. Any part may be null.
function hashInputs(ctx) {
  const v = ctx.volSurface ?? []
  const c = ctx.conditions
  return 'v4:' + JSON.stringify({
    conditions: c ? [c.elevated.map(e => [e.name, e.state]), c.forks] : null,
    gap: ctx.overnight ? [ctx.overnight.session, ctx.overnight.gapLabel] : null,
    front: v.map(p => [p.exp, Math.round(p.ivPct), p.kink, p.events]),
    oneDay: ctx.oneDay ? [ctx.oneDay.session, ctx.oneDay.flagged, Math.round((ctx.oneDay.pct ?? 0) / 5)] : null,
  })
}

function buildPrompt(ctx) {
  const c = ctx.conditions
  const conditions = c ? [
    `  Daily data as of ${c.asOf}. Levels run watch, stress, break.`,
    ...c.elevated.map(e => `  - ${e.name}: ${e.state} since ${e.since} (${e.readings.join('; ')})`),
    ...c.forks.map(f => `  - ${f.title}: ${f.label}`),
    `  Normal: ${c.normal.join(', ') || 'none'}`,
  ].join('\n') : '  (unavailable)'
  const on = ctx.overnight
  const overnight = on
    ? `  Session ${on.session}: ${on.summary}${on.provisional ? ' (provisional, before 8:30 CT)' : ''}`
    : '  (unavailable)'
  const surface = (ctx.volSurface ?? []).length
    ? ctx.volSurface.map(p => `  - ${p.exp}: ATM IV ${p.ivPct.toFixed(1)}%${p.fwdPct != null ? `, forward ${p.fwdPct.toFixed(1)}%` : ''}${p.kink ? ', KINK (>15% above neighbours)' : ''}${p.events.length ? `, events: ${p.events.join(', ')}` : ''}`).join('\n')
    : '  (unavailable)'
  const kinks = (ctx.volSurface ?? []).filter(p => p.kink).map(p => p.exp)
  const kinkLine = ctx.volSurface ? `  Kinks flagged by the surface model: ${kinks.length ? kinks.join(', ') : 'NONE'}` : ''
  const o = ctx.oneDay
  const oneDay = o
    ? `  Next session ${o.session}${o.events.length ? ` (${o.events.join(', ')})` : ''}: one-day vol (VIX1D/VIX9D) ${o.pct >= 0 ? '+' : ''}${o.pct}% vs ${o.closure ? 'its usual weekend/holiday level' : 'usual'}, ${o.flagged ? 'FLAGGED (>+15%)' : 'not flagged'}.`
    : '  (unavailable)'
  return `You write a short pre-market read for an options-focused trader who watches the SPX vol surface, overnight futures and market conditions. Use ONLY the data below. Minto pyramid style: the single governing conclusion first, then grouped reasons, then what to watch.

Output EXACTLY this structure and nothing else, no preamble, no markdown headers, no asterisks:

Bottom line: <one sentence: how much movement is being priced for today and the coming days, and the main reason>
Why:
- <reason 1, specific with numbers>
- <reason 2, specific with numbers>
- <reason 3, specific with numbers, optional>
Watch: <one sentence naming the specific date, event or level that matters most and why>

Rules:
- 2 to 3 "Why" bullets, one line each, each tied to a number from the data. Group related items.
- Name events by their expiry date. A KINK means the market prices that date well above its neighbours; say so when present. When a major event is on the curve with NO kink, say the market is not paying up for it.
- Only the expiries listed under "Kinks flagged" are kinks. Never call any other date a kink or "elevated vs neighbours" from the raw IVs, especially the first (expiring) date, whose IV is naturally higher and noisier.
- The one-day vol flag and kinks are descriptive tracking, not trade signals. Never turn them into a buy/sell call or a directional forecast. Do not predict direction from any input.
- MARKET CONDITIONS are slow, daily background. Mention at most two, only at the level shown, and do not claim one caused another.
- If a section is unavailable, ignore it; never invent values.
- Do not restate the label inside its own sentence. A trader scans this in five seconds.

OVERNIGHT ES:
${overnight}

ONE-DAY VOL READOUT:
${oneDay}

SPX VOL SURFACE (front expiries):
${surface}
${kinkLine}

MARKET CONDITIONS:
${conditions}

Write the read now:`
}

// Model swap 2026-07-17: matched the aggregator's swap (see
// api/aggregate-geo-regime.js for the full comparison writeup). claude-sonnet-4-6
// cost ~180-250K 1min.ai credit per call; gemini-2.5-flash measured ~18.5K on the
// real aggregator prompt (~10-13x cheaper) with comparable analytical depth —
// unlike gpt-4o-mini, which was rejected there for shallow output. This prompt is
// far smaller than the aggregator's, so quality risk is lower still, but the
// Minto structure is load-bearing for SynthesisPanel's parser — verified after
// the swap that gemini still emits Bottom line: / Why: / - / Session lean:.
// 2026-10: 1min.ai dropped gemini-2.5-flash (UNSUPPORTED_MODEL); gemini-3-flash-preview is the working successor.
const MODEL = 'gemini-3-flash-preview'

function sleep(ms) { return new Promise(res => setTimeout(res, ms)) }

// Single attempt, capped so a hang can't eat the retry budget. Throws on any
// failure so the caller decides whether to retry.
async function callOneMinOnce(prompt, key) {
  const r = await fetch('https://api.1min.ai/api/chat-with-ai', {
    method: 'POST',
    signal: AbortSignal.timeout(30000), // ~3x headroom over the 11s observed for this prompt
    headers: { 'Content-Type': 'application/json', 'API-KEY': key },
    body: JSON.stringify({ type: 'CHAT', model: MODEL, promptObject: { prompt, isMixed: false } }),
  })
  if (!r.ok) throw new Error(`1min.ai ${r.status}: ${(await r.text()).slice(0, 200)}`)
  const data = await r.json()
  const text = data?.aiRecord?.aiRecordDetail?.resultObject?.[0]
  if (!text) throw new Error(`Unexpected response shape: ${JSON.stringify(data).slice(0, 200)}`)
  return { text: String(text).trim(), credit: data?.aiRecord?.metadata?.credit ?? null }
}

// One retry after a short backoff — same rationale as the aggregator: gemini's
// longer call duration widens the window for a transient 1min.ai gateway 500,
// and here a failure means the panel shows "Synthesis unavailable" until the
// next refresh, so absorbing it in-invocation is worth ~3s.
async function callOneMin(prompt, key) {
  try {
    return await callOneMinOnce(prompt, key)
  } catch (firstErr) {
    await sleep(3000)
    try {
      return await callOneMinOnce(prompt, key)
    } catch (secondErr) {
      throw new Error(`1min.ai failed twice — first: ${firstErr.message} | retry: ${secondErr.message}`)
    }
  }
}

// ── Treasury auction synthesis (id=2 in synthesis_cache) ──

// Payload = summaryPayload() from src/lib/treasuryMetrics.js. Hashing the whole payload
// means a new auction or a changed baseline regenerates the summary.
function hashTreasuryInputs(payload) {
  return `v2:${JSON.stringify(payload)}`
}

const METRIC_FMT = {
  bidToCover: ['bid/cover', v => `${v.toFixed(2)}x`, d => d.toFixed(2)],
  dispersionBp: ['dispersion', v => `${v.toFixed(1)}bp`, d => `${d.toFixed(1)}bp`],
  directPct: ['direct', v => `${v.toFixed(1)}%`, d => `${d.toFixed(1)}pp`],
  indirectPct: ['indirect', v => `${v.toFixed(1)}%`, d => `${d.toFixed(1)}pp`],
  dealerPct: ['dealer', v => `${v.toFixed(1)}%`, d => `${d.toFixed(1)}pp`],
  endUserPct: ['direct+indirect', v => `${v.toFixed(1)}%`, d => `${d.toFixed(1)}pp`],
}

function metricText(key, m) {
  const [label, fv, fd] = METRIC_FMT[key]
  if (m.value == null) return `${label} n/a`
  if (!m.n) return `${label} ${fv(m.value)} (no baseline)`
  return `${label} ${fv(m.value)} (avg ${fv(m.baselineAvg)}, Δ ${m.delta > 0 ? '+' : ''}${fd(m.delta)}, n=${m.n}, ${m.read})`
}

function buildTreasuryPrompt({ evidence = [], flagged = [], next }) {
  const lines = evidence.map(e =>
    `  ${e.tenor} ${e.date}${e.reopening ? ' (reopening)' : ''}: high yield ${e.highYield?.toFixed(3)}%; ` +
    Object.keys(METRIC_FMT).map(k => metricText(k, e.metrics[k])).join('; ')
  ).join('\n')
  const flaggedText = flagged.length
    ? flagged.map(f => `  ${f.date} ${f.tenor}: ${f.issues.join('; ')}`).join('\n')
    : '  none'
  const nextText = next
    ? `${next.date} ${next.tenor}${next.reopening ? ' reopening' : ''}${next.sizeBn != null ? ` $${next.sizeBn.toFixed(0)}B` : ''}`
    : 'none announced yet'

  return `You write a short descriptive read of recent US Treasury nominal coupon auctions for a trader who is still learning to read them. Use ONLY the computed fields below. Do not cite any number that does not appear in them.

DEFINITIONS
- dispersion = high yield − median yield. It is ≥ 0 by construction and measures bid spread, not weakness. Never call it a tail and never use it as evidence of weak or strong demand.
- The auction tail (high yield vs when-issued yield) is not part of this data. Do not mention tails at all.
- Bidder shares are % of competitive accepted. Indirect = bids placed through a dealer: asset managers, funds and foreign official accounts alike. Never describe indirect share as foreign demand. Dealer = the residual primary dealers had to take. direct+indirect = combined end-user take; a move between direct and indirect is not lost demand.
- avg = trailing average over n prior same-tenor auctions (max 6); Δ = value − avg; the last word (better / worse / inline / neutral) is the pre-computed read. neutral = a bucket shift that is not graded on its own.

RULES
- Every weak/strong/soft/firm claim must name the tenor, the metric, its Δ and n (e.g. "7Y bid/cover 2.42x, −0.08 vs its 6-auction average, n=6"). Base these claims on bid/cover, dealer and direct+indirect only (the graded metrics).
- Treat n < 3 as thin evidence and say so.
- If a tenor's metrics point in different directions (e.g. indirect down but direct up, or bid/cover lower while direct+indirect is higher), call it mixed.
- Descriptive only, no trade recommendations. Plain prose, no bullets or headers.

FORMAT — exactly 5 sentences, 150 words maximum in total:
1. The overall read in one clause.
2. Tenors that support a weaker-demand read, each with its evidence.
3. Tenors that contradict it, each with its evidence.
4. Tenors with mixed or thin evidence.
5. What the next scheduled auction will show — what to watch, not a prediction.

LATEST CLEAN AUCTION PER TENOR
${lines}

EXCLUDED FOR DATA-QUALITY FLAGS
${flaggedText}

NEXT SCHEDULED COUPON AUCTION (official announcement): ${nextText}

Write the summary now:`
}

async function handleTreasury(req, res) {
  const key = process.env.ONEMIN_KEY
  if (!key) return res.status(500).json({ error: 'ONEMIN_KEY not configured' })
  let body
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body }
  catch { return res.status(400).json({ error: 'Invalid JSON body' }) }
  if (!Array.isArray(body?.evidence) || !body.evidence.length) return res.status(400).json({ error: 'evidence array required' })

  const currentHash = hashTreasuryInputs(body)
  const cached = await cacheRead(2)
  if (cached?.paragraph && cached.input_hash === currentHash) {
    return res.status(200).json({ paragraph: cached.paragraph, cached: true })
  }
  const prompt = buildTreasuryPrompt(body)
  try {
    const { text: trimmed } = await callOneMin(prompt, key)
    await cacheWrite(trimmed, currentHash, 2)
    return res.status(200).json({ paragraph: trimmed, cached: false })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}

export default async function handler(req, res) {
  const type = req.query?.type ?? new URL(req.url, `http://${req.headers.host}`).searchParams.get('type')

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  // Route: POST /api/synthesis?type=treasury
  if (type === 'treasury') return handleTreasury(req, res)

  const key = process.env.ONEMIN_KEY
  if (!key) return res.status(500).json({ error: 'ONEMIN_KEY not configured' })
  let body
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body }
  catch { return res.status(400).json({ error: 'Invalid JSON body' }) }
  const ctx = body?.context
  if (!ctx || !(ctx.conditions || ctx.volSurface || ctx.overnight)) return res.status(400).json({ error: 'context required' })
  const now = Date.now()
  const currentHash = hashInputs(ctx)
  // The private site sends contagion states, so it gets its own cache row. That also keeps them off the public site.
  const row = ctx.conditions ? 3 : 1
  const cached = await cacheRead(row)
  if (cached?.paragraph &&
      now - new Date(cached.created_at).getTime() < CACHE_TTL_MS &&
      cached.input_hash === currentHash) {
    return res.status(200).json({ paragraph: cached.paragraph, cached: true })
  }
  const prompt = buildPrompt(ctx)
  try {
    const { text: trimmed } = await callOneMin(prompt, key)
    await cacheWrite(trimmed, currentHash, row)
    return res.status(200).json({ paragraph: trimmed, cached: false })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
