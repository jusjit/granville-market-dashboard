// Physical oil market checks — descriptive only, never fed to the geo-regime LLM.
// Each source is best-effort: a failure returns null for that block.

const UA = { 'User-Agent': 'Mozilla/5.0 GranvilleDashboard/1.0' }
const CHOKEPOINT_IDS = ['hormuz_strait', 'bab_el_mandeb', 'suez']

async function get(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r
}

// Dated Brent spot (FRED, ~1 week lag) minus front-month futures close on the same day.
async function fetchBrentSpread() {
  const key = process.env.FRED_KEY || process.env.VITE_FRED_KEY
  if (!key) return null
  const [fred, yahoo] = await Promise.all([
    get(`https://api.stlouisfed.org/fred/series/observations?series_id=DCOILBRENTEU&api_key=${key}&file_type=json&sort_order=desc&limit=40`).then(r => r.json()),
    get('https://query1.finance.yahoo.com/v8/finance/chart/BZ=F?range=3mo&interval=1d').then(r => r.json()),
  ])
  const result = yahoo.chart?.result?.[0]
  if (!result) return null
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  const futures = {}
  result.timestamp.forEach((t, i) => {
    const date = new Date(t * 1000).toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
    const close = result.indicators.quote[0].close[i]
    if (close != null && date < today) futures[date] = close
  })
  const matched = (fred.observations ?? [])
    .filter(o => o.value !== '.' && futures[o.date] != null)
    .map(o => ({ date: o.date, spot: Number(o.value), futures: futures[o.date], spread: Number(o.value) - futures[o.date] }))
  if (!matched.length) return null
  const recent = matched.slice(0, 20)
  return {
    ...matched[0],
    avg20: recent.reduce((s, m) => s + m.spread, 0) / recent.length,
    sessions: recent.length,
  }
}

function parseCsv(text) {
  return text.split(/\r?\n/).filter(Boolean)
    .map(line => [...line.matchAll(/"([^"]*)"/g)].map(m => m[1].trim()))
}
const num = s => {
  const n = Number(String(s ?? '').replace(/,/g, ''))
  return s && Number.isFinite(n) ? n : null
}

// EIA Weekly Petroleum Status Report (keyless CSVs). Stocks in million barrels.
async function fetchEia() {
  const [t1, t9] = await Promise.all([1, 9].map(n =>
    get(`https://ir.eia.gov/wpsr/table${n}.csv`).then(r => r.text()).then(parseCsv)))
  const weekEnding = t1[0]?.[1]
  const stocks = [
    ['Crude (ex-SPR)', 'Commercial (Excluding SPR)'],
    ['Strategic reserve', 'Strategic Petroleum Reserve (SPR)'],
    ['Gasoline', 'Total Motor Gasoline'],
    ['Distillate', 'Distillate Fuel Oil'],
  ].map(([label, name]) => {
    const row = t1.find(r => r[0] === name)
    return row && { label, value: num(row[1]), weekChange: num(row[3]), yearPct: num(row[7]) }
  }).filter(Boolean)
  const util = t9.find(r => r[1] === 'Percent Utilization')
  if (!stocks.length && !util) return null
  return {
    weekEnding,
    stocks,
    utilization: util ? { value: num(util[2]), prior: num(util[3]), yearAgo: num(util[4]) } : null,
  }
}

// PortWatch-derived transit estimates already carried in the World Monitor snapshot.
function chokepointFlows(raw) {
  return (raw?.chokepoints ?? [])
    .filter(c => CHOKEPOINT_IDS.includes(c.id) && c.flowEstimate)
    .map(c => ({
      id: c.id,
      name: c.name,
      currentMbd: c.flowEstimate.currentMbd,
      baselineMbd: c.flowEstimate.baselineMbd,
      flowRatio: c.flowEstimate.flowRatio,
      date: c.flowEstimate.latestDate,
      transits7d: c.transitSummary?.officialAvg7d ?? null,
      transitsBaseline: c.transitSummary?.baselineAvgDaily ?? null,
    }))
}

export async function fetchPhysicalOil(snapshotRawChokepoints) {
  const [spread, eia] = await Promise.all([
    fetchBrentSpread().catch(() => null),
    fetchEia().catch(() => null),
  ])
  return { spread, eia, flows: chokepointFlows(snapshotRawChokepoints) }
}
