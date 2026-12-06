// Headline gathering for the geo monitor: query planning, Google News RSS, and
// clustering. Clustering keeps a count of how many outlets ran each story rather
// than discarding copies — heavy coverage is itself an importance signal.

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36' }
const GOOGLE_PER_QUERY = 10
const FOLLOW_UP_PER_QUERY = 8
const MAX_CLUSTERS = 150
const FOLLOW_UP_MAX_AGE_MS = 72 * 3600 * 1000

// Specific actors/places, not generic themes: a broad term like "trade war" returns
// local-news noise, while a dominant story crowds smaller developments out of a broad query.
export const CORE_QUERIES = [
  'iran war OR "strait of hormuz" OR "hormuz" tanker',
  'houthi OR "ansar allah" OR yemen OR "red sea" shipping',
  'saudi arabia attack OR "ras tanura" OR aramco',
  'israel iran OR netanyahu OR "israeli government"',
  'russia ukraine war OR kyiv OR zaporizhzhia',
  'taiwan strait OR "south china sea" OR pla military',
  'north korea OR korea missile',
  'OPEC OR "oil price" OR brent OR "crude supply"',
  'LNG OR qatar OR "natural gas" supply disruption',
  'sanctions OR blockade OR embargo oil',
  'NATO OR nuclear OR "ballistic missile"',
  'cyberattack pipeline OR "power grid" OR port',
  'rare earth OR "chip export" OR "export controls" semiconductor',
]
export const GNEWS_QUERY_COUNT = 10 // free tier is ~100 requests/day, shared across cron runs

// Countries/chokepoints already named in CORE_QUERIES don't need a dynamic search.
const CORE_COUNTRIES = new Set(['IR', 'YE', 'SA', 'IL', 'RU', 'UA', 'TW', 'KP', 'KR', 'CN', 'QA'])
const CORE_CHOKEPOINTS = new Set(['hormuz_strait', 'bab_el_mandeb', 'taiwan_strait'])
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

const clean = s => String(s ?? '').replace(/[^\p{L}\p{N} '-]/gu, ' ').replace(/\s+/g, ' ').trim()

export function buildQueries(signals, priorRuins, now = Date.now()) {
  const dynamic = []
  const cps = signals?.chokepoints?.chokepoints ?? []
  for (const c of cps) {
    if (c.status === 'red' && !CORE_CHOKEPOINTS.has(c.id)) dynamic.push(`"${clean(c.name)}"`)
  }
  const cii = (signals?.riskScores?.ciiScores ?? [])
    .filter(c => c.region && !CORE_COUNTRIES.has(c.region))
    .sort((a, b) => (b.combinedScore ?? 0) - (a.combinedScore ?? 0))
    .slice(0, 3)
  for (const c of cii) {
    let name
    try { name = regionNames.of(c.region) } catch { name = null }
    if (name && name !== c.region) dynamic.push(`"${name}" conflict OR attack OR military`)
  }

  const followUps = []
  const fresh = priorRuins?.publishedAt && now - new Date(priorRuins.publishedAt).getTime() < FOLLOW_UP_MAX_AGE_MS
  if (fresh) {
    for (const s of priorRuins.missedStories ?? []) {
      const q = clean(s.query).slice(0, 80)
      if (q.length >= 6) followUps.push({ q, story: s.story })
    }
  }
  return { core: CORE_QUERIES, dynamic: dynamic.slice(0, 5), followUps: followUps.slice(0, 6) }
}

const decode = s => String(s)
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

const field = (item, tag) => item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? ''

export async function fetchGoogleNews(query, { when = '2d', max = GOOGLE_PER_QUERY } = {}) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:${when}`)}&hl=en-US&gl=US&ceid=US:en`
  let r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) })
  if (r.status === 429) { // a burst of parallel searches got throttled on 2026-12-06; one slow retry
    await new Promise(res => setTimeout(res, 2500))
    r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) })
  }
  if (!r.ok) throw new Error(`Google News HTTP ${r.status}`)
  const out = []
  for (const item of (await r.text()).match(/<item>[\s\S]*?<\/item>/g) ?? []) {
    const sourceTag = item.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/)
    const sourceName = sourceTag ? decode(sourceTag[2]).trim() : ''
    let title = decode(field(item, 'title')).trim()
    if (sourceName && title.endsWith(` - ${sourceName}`)) title = title.slice(0, -(sourceName.length + 3))
    const link = decode(field(item, 'link')).trim()
    const when = new Date(decode(field(item, 'pubDate')))
    if (!title || !link.startsWith('https://') || Number.isNaN(when.getTime())) continue
    let domain = 'news.google.com'
    try { if (sourceTag) domain = new URL(sourceTag[1]).hostname } catch { /* keep default */ }
    out.push({ title, url: link, domain, seendate: when.toISOString() })
    if (out.length >= max) break
  }
  return out
}

// Runs the searches a few at a time (Google throttles bursts); same shape as Promise.allSettled.
export async function fetchGoogleMany(queries, limit = 4) {
  const out = new Array(queries.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(limit, queries.length) }, async () => {
    while (next < queries.length) {
      const i = next++
      try { out[i] = { status: 'fulfilled', value: await fetchGoogleNews(queries[i]) } }
      catch (e) { out[i] = { status: 'rejected', reason: e } }
    }
  }))
  return out
}

export function fetchFollowUps(followUps) {
  return Promise.all(followUps.map(async f => {
    try {
      const articles = await fetchGoogleNews(f.q, { when: '2d', max: FOLLOW_UP_PER_QUERY })
      return { ...f, articles }
    } catch (e) { return { ...f, articles: [], error: e.message } }
  }))
}

const normalize = t => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
function similar(a, b) {
  if (a === b) return true
  const [short, long] = a.length < b.length ? [a, b] : [b, a]
  if (short.length > 20 && long.includes(short)) return true
  const aw = new Set(a.split(' ')), bw = b.split(' ')
  if (bw.length <= 3) return false
  return bw.filter(w => aw.has(w)).length / Math.max(aw.size, bw.length) > 0.7
}

// groups: [{ tag, articles: [...], priority? }]; priority groups (targeted searches for stories we
// already know we missed) are always kept. Merges near-identical titles into one cluster that
// remembers how many outlets ran it, then picks MAX_CLUSTERS by round-robin across queries
// so each topic keeps its best items; widely-covered stories always make the cut.
export function clusterAndSelect(groups) {
  const clusters = []
  for (const g of groups) {
    g.articles.forEach((a, rank) => {
      const norm = normalize(a.title)
      const hit = clusters.find(c => similar(norm, c.norm))
      if (hit) {
        hit.copies++
        if (hit.outlets.length < 6 && !hit.outlets.includes(a.domain)) hit.outlets.push(a.domain)
        hit.rank = Math.min(hit.rank, rank)
        hit.priority ||= !!g.priority
        if (a.seendate > hit.article.seendate) hit.article = { ...hit.article, seendate: a.seendate }
      } else {
        clusters.push({ norm, article: a, copies: 1, outlets: [a.domain], rank, priority: !!g.priority })
      }
    })
  }
  clusters.sort((a, b) => b.priority - a.priority || (b.copies >= 3) - (a.copies >= 3) || a.rank - b.rank || b.copies - a.copies)
  return clusters.slice(0, MAX_CLUSTERS).map(c => ({
    ...c.article,
    ...(c.copies > 1 ? { copies: c.copies, outlets: c.outlets } : {}),
  }))
}
