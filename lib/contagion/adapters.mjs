// One adapter per data provider. Each takes (params, ctx) and returns [{ date: 'YYYY-MM-DD', value }]
// for observations on or after ctx.since. Missing values are dropped, never filled in.
// ctx: { since, today, env, get(url, options) } where get() caches and retries within one run.

import { inflateRawSync } from 'node:zlib'

const USER_AGENT = 'data-fetch/1.0'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const RETRY_STATUS = new Set([429, 500, 502, 503, 504])

// Error text is stored and shown, so request URLs (which can hold keys) never go into it.
export function createHttp({ fetchImpl = fetch, retryDelays = [2000, 5000, 10000, 15000], timeoutMs = 60000 } = {}) {
  const cache = new Map()
  async function load(url, { headers, binary = false, accept = body => (binary ? body.length > 0 : body.trim() !== ''), ...options } = {}) {
    const host = new URL(url).host
    for (let attempt = 0; ; attempt++) {
      let problem, wait = retryDelays[attempt]
      try {
        const r = await fetchImpl(url, { ...options, headers: { 'User-Agent': USER_AGENT, ...headers }, signal: AbortSignal.timeout(timeoutMs) })
        if (r.ok) {
          const body = binary ? Buffer.from(await r.arrayBuffer()) : await r.text()
          if (accept(body)) return body
          // The Fed builds downloads on request and answers with an empty file until one is ready.
          problem = `${host} returned no data`
        } else {
          problem = `${host} returned HTTP ${r.status}`
          if (!RETRY_STATUS.has(r.status)) wait = undefined
        }
        const after = Number(r.headers.get('retry-after'))
        if (wait !== undefined && after > 0) wait = Math.min(after * 1000, 30000)
      } catch (e) {
        problem = `${host} ${e.name === 'TimeoutError' ? 'timed out' : 'could not be reached'}`
      }
      if (wait === undefined) throw new Error(problem)
      await sleep(wait)
    }
  }
  return (url, options) => {
    const key = `${url}|${options?.body ?? ''}`
    if (!cache.has(key)) cache.set(key, load(url, options))
    return cache.get(key)
  }
}

// ── Parsing helpers ─────────────────────────────────────────────────────────
export function parseCsv(text) {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).map(line => {
    const cells = []
    for (const m of line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)) cells.push((m[1] ?? m[2] ?? '').replace(/""/g, '"').trim())
    return cells
  })
}
export function num(v) {
  if (v == null) return null
  const s = String(v).replace(/,/g, '').trim()
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}
const pad = n => String(n).padStart(2, '0')
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const monthNumber = name => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1
const usDate = s => { const [m, d, y] = s.split('/'); return `${y}-${pad(m)}-${pad(d)}` }
const mdy = iso => { const [y, m, d] = iso.split('-'); return `${m}/${d}/${y}` }
const yearsFrom = ({ since, today }) => {
  const first = Number(since.slice(0, 4)), last = Number(today.slice(0, 4))
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}
export function newYorkMinutes(now = new Date()) {
  const [h, m] = now.toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' }).split(':').map(Number)
  return h * 60 + m
}
const need = (value, what) => { if (value === undefined || value === -1 || value === null) throw new Error(`${what} not found; the source may have changed its format`); return value }
const requireKey = (env, name) => { if (!env[name]) throw new Error(`${name} is not set`); return env[name] }

export function lastPerCompletedWeek(rows, today) {
  const monday = iso => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }
  const weeks = new Map()
  for (const r of rows) if (monday(r.date) < monday(today)) weeks.set(monday(r.date), r)
  return [...weeks.values()]
}

// ── Adapters ────────────────────────────────────────────────────────────────
async function treasury({ curve, tenor }, ctx) {
  const type = curve === 'real' ? 'daily_treasury_real_yield_curve' : 'daily_treasury_yield_curve'
  const files = []
  for (const y of yearsFrom(ctx)) files.push(await ctx.get(`https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${y}/all?type=${type}&field_tdr_date_value=${y}&page&_format=csv`))
  return files.flatMap(text => {
    const [head, ...rows] = parseCsv(text)
    // In the first days of January the new year's file has no rows, and may have no header.
    if (!rows.length) return []
    const col = need(head.findIndex(h => h.toLowerCase() === tenor.toLowerCase()), `Treasury column ${tenor}`)
    return rows.map(r => ({ date: usDate(r[0]), value: num(r[col]) }))
  })
}

async function nyfed(p, ctx) {
  const base = 'https://markets.newyorkfed.org/api'
  const scale = 1 / (p.divide_by ?? 1)
  if (p.rate) {
    const j = JSON.parse(await ctx.get(`${base}/rates/${p.rate}/search.json?startDate=${ctx.since}&endDate=${ctx.today}`))
    return need(j.refRates, 'NY Fed rates').map(r => ({ date: r.effectiveDate, value: num(r[p.field]) }))
  }
  if (p.operation === 'soma') {
    const j = JSON.parse(await ctx.get(`${base}/soma/summary.json`))
    return need(j.soma?.summary, 'NY Fed SOMA summary').map(r => ({ date: r.asOfDate, value: num(r[p.field]) === null ? null : num(r[p.field]) * scale }))
  }
  // Several operations can run on one day, so accepted amounts are added up.
  const j = JSON.parse(await ctx.get(`${base}/rp/results/search.json?startDate=${ctx.since}&endDate=${ctx.today}&operationTypes=Repo`))
  const days = new Map()
  for (const o of need(j.repo?.operations, 'NY Fed repo operations')) {
    const v = num(o[p.field])
    if (o.auctionStatus === 'Results' && v !== null) days.set(o.operationDate, (days.get(o.operationDate) ?? 0) + v * scale)
  }
  return [...days].map(([date, value]) => ({ date, value }))
}

// Fed term-structure model file (Kim and Wright), one CSV with the full history.
async function fed_kim_wright({ column }, ctx) {
  const rows = parseCsv(await ctx.get('https://www.federalreserve.gov/data/yield-curve-tables/feds200533.csv'))
  const h = need(rows.findIndex(r => r[0] === 'Date'), 'Kim-Wright header row')
  const col = need(rows[h].indexOf(column), `Kim-Wright column ${column}`)
  return rows.slice(h + 1).map(r => ({ date: r[0], value: num(r[col]) }))
}

// Fed Data Download Program. columns are tried in order, so a predecessor series can fill earlier dates.
async function fed_ddp({ release, package: pkg, columns, divide_by = 1 }, ctx) {
  const url = `https://www.federalreserve.gov/datadownload/Output.aspx?rel=${release}&series=${pkg}&lastobs=&from=${mdy(ctx.since)}&to=${mdy(ctx.today)}&filetype=csv&label=include&layout=seriescolumn`
  const rows = parseCsv(await ctx.get(url))
  const h = need(rows.findIndex(r => r[0] === 'Time Period'), `Fed ${release} header row`)
  const cols = columns.map(c => need(rows[h].indexOf(c), `Fed column ${c}`))
  return rows.slice(h + 1).map(r => {
    const value = cols.map(c => num(r[c])).find(v => v !== null)
    // Quarterly files label rows 2026Q3; those are dated to the first day of the quarter.
    return { date: r[0].replace(/^(\d{4})Q([1-4])$/, (_, y, q) => `${y}-${pad(q * 3 - 2)}-01`), value: value === undefined ? null : value / divide_by }
  })
}

// Reads one worksheet of an .xlsx file into rows of { A: 'text', B: '1.5' }.
export function readSheet(file, sheetName) {
  const entries = {}
  const end = need(file.lastIndexOf(Buffer.from('PK\x05\x06')), 'Spreadsheet index')
  for (let i = 0, p = file.readUInt32LE(end + 16); i < file.readUInt16LE(end + 10); i++) {
    const [method, size, nameLen, extraLen, noteLen] = [file.readUInt16LE(p + 10), file.readUInt32LE(p + 20), file.readUInt16LE(p + 28), file.readUInt16LE(p + 30), file.readUInt16LE(p + 32)]
    const at = file.readUInt32LE(p + 42), start = at + 30 + file.readUInt16LE(at + 26) + file.readUInt16LE(at + 28)
    entries[file.toString('utf8', p + 46, p + 46 + nameLen)] = () => {
      const data = file.subarray(start, start + size)
      return (method === 0 ? data : inflateRawSync(data)).toString('utf8')
    }
    p += 46 + nameLen + extraLen + noteLen
  }
  const read = name => need(entries[name], `Spreadsheet part ${name}`)()
  const plain = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  const tags = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}\\s([^>]*)>`, 'g'))].map(m => Object.fromEntries([...m[1].matchAll(/([\w:]+)="([^"]*)"/g)].map(a => [a[1], plain(a[2])])))
  const sheet = need(tags(read('xl/workbook.xml'), 'sheet').find(s => s.name === sheetName), `Worksheet "${sheetName}"`)
  const target = need(tags(read('xl/_rels/workbook.xml.rels'), 'Relationship').find(r => r.Id === sheet['r:id']), 'Worksheet file').Target
  const texts = entries['xl/sharedStrings.xml'] ? [...read('xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map(m => plain([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(t => t[1]).join(''))) : []
  return [...read(target.startsWith('/') ? target.slice(1) : `xl/${target}`).matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map(row => {
    const cells = {}
    for (const [, attrs, body] of row[1].matchAll(/<c\s([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const v = body?.match(/<v>([^<]*)<\/v>/)?.[1]
      if (v !== undefined) cells[attrs.match(/r="([A-Z]+)/)[1]] = /t="s"/.test(attrs) ? texts[v] : v
    }
    return cells
  })
}

// New York Fed Household Debt and Credit Report: one spreadsheet a quarter, holding the full history.
async function nyfed_hhdc({ sheet, column }, ctx) {
  const page = await ctx.get('https://www.newyorkfed.org/microeconomics/hhdc/background.html')
  const files = [...page.matchAll(/\/medialibrary\/interactives\/householdcredit\/data\/xls\/hhd_c_report_(\d{4}q[1-4])\.xlsx/gi)].sort((a, b) => (a[1].toLowerCase() < b[1].toLowerCase() ? 1 : -1))
  const rows = readSheet(await ctx.get(`https://www.newyorkfed.org${need(files[0], 'NY Fed household debt file')[0]}`, { binary: true }), sheet)
  const col = need(Object.entries(need(rows.find(r => Object.values(r).includes(column)), `NY Fed column ${column}`)).find(([, v]) => v === column), column)[0]
  // Dated to the last day of the quarter, because balances are measured then.
  return rows.flatMap(r => {
    const m = r.A?.match(/^(\d{2}):Q([1-4])$/)
    return m ? [{ date: `20${m[1]}-${['03-31', '06-30', '09-30', '12-31'][m[2] - 1]}`, value: num(r[col]) }] : []
  })
}

async function eia({ series, frequency, divide_by = 1 }, ctx) {
  const key = requireKey(ctx.env, 'EIA_API_KEY')
  const out = []
  // This route ignores date filters and returns up to 5,000 rows per page, newest first.
  for (let offset = 0; ;) {
    const j = JSON.parse(await ctx.get(`https://api.eia.gov/v2/seriesid/PET.${series}.${frequency}?api_key=${key}&offset=${offset}`))
    const data = need(j.response?.data, `EIA series ${series}`)
    for (const r of data) out.push({ date: r.period, value: num(r.value) === null ? null : num(r.value) / divide_by })
    offset += data.length
    if (!data.length || offset >= Number(j.response.total) || data.at(-1).period < ctx.since) return out
  }
}

async function mof_japan({ tenor }, ctx) {
  const base = 'https://www.mof.go.jp/english/policy/jgbs/reference/interest_rate'
  const out = new Map()
  // The history file stops at the end of last month; the other file holds the current month.
  for (const url of [`${base}/historical/jgbcme_all.csv`, `${base}/jgbcme.csv`]) {
    const rows = parseCsv(await ctx.get(url))
    const h = need(rows.findIndex(r => r[0] === 'Date'), 'Japan MoF header row')
    const col = need(rows[h].indexOf(tenor), `Japan MoF column ${tenor}`)
    for (const r of rows.slice(h + 1)) {
      const m = r[0].match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/)
      if (m) out.set(`${m[1]}-${pad(m[2])}-${pad(m[3])}`, num(r[col]))
    }
  }
  return [...out].map(([date, value]) => ({ date, value }))
}

async function boe({ series }, ctx) {
  const [y, m, d] = ctx.since.split('-')
  const from = `${d}/${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)}/${y}`
  const rows = parseCsv(await ctx.get(`https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=${from}&Dateto=now&SeriesCodes=${series}&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`))
  const col = need(rows[0]?.indexOf(series), `Bank of England series ${series}`)
  return rows.slice(1).map(r => {
    const [day, mon, year] = r[0].split(' ')
    return { date: `${year}-${pad(monthNumber(mon))}-${pad(day)}`, value: num(r[col]) }
  })
}

async function ecb_fx({ base, quote }, ctx) {
  const j = JSON.parse(await ctx.get(`https://api.frankfurter.app/${ctx.since}..${ctx.today}?from=${base}&to=${quote}`))
  return Object.entries(need(j.rates, 'ECB rates')).map(([date, r]) => ({ date, value: num(r[quote]) }))
}

// Face value per contract: 2-year futures are $200k, the other Treasury contracts here are $100k.
const FACE = { '042601': 200000 }
async function cftc_tff({ codes, group, measure }, ctx) {
  const long = `${group}_positions_long`, short = `${group}_positions_short`
  const q = new URLSearchParams({
    $select: `report_date_as_yyyy_mm_dd,cftc_contract_market_code,${long},${short}`,
    $where: `cftc_contract_market_code in (${codes.map(c => `'${c}'`).join(',')}) AND report_date_as_yyyy_mm_dd >= '${ctx.since}T00:00:00.000'`,
    $order: 'report_date_as_yyyy_mm_dd', $limit: '50000',
  })
  const days = new Map()
  for (const r of JSON.parse(await ctx.get(`https://publicreporting.cftc.gov/resource/gpe5-46if.json?${q}`))) {
    const net = num(r[long]) - num(r[short])
    const add = measure === 'net_short_face' ? -net * (FACE[r.cftc_contract_market_code] ?? 100000) / 1e9 : net
    const date = r.report_date_as_yyyy_mm_dd.slice(0, 10)
    days.set(date, (days.get(date) ?? 0) + add)
  }
  return [...days].map(([date, value]) => ({ date, value }))
}

async function cboe({ symbol }, ctx) {
  const [, ...rows] = parseCsv(await ctx.get(`https://cdn.cboe.com/api/global/us_indices/daily_prices/${symbol}_History.csv`))
  return rows.map(r => ({ date: usDate(r[0]), value: num(r.at(-1)) }))
}

async function tradier({ symbol }, ctx) {
  const key = requireKey(ctx.env, 'TRADIER_KEY')
  const j = JSON.parse(await ctx.get(`https://api.tradier.com/v1/markets/history?symbol=${symbol}&interval=daily&start=${ctx.since}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    accept: text => !text.includes('"history":null'), // seen now and then for symbols that do have history
  }))
  const rows = [need(j.history?.day, `Tradier history for ${symbol}`)].flat().map(r => ({ date: r.date, value: num(r.close) }))
  // Until the session ends, today's bar holds the latest price, not a close.
  return rows.filter(r => r.date !== ctx.today || newYorkMinutes(ctx.now) >= 16 * 60 + 20)
}

async function ofr({ column }, ctx) {
  const [head, ...rows] = parseCsv(await ctx.get('https://www.financialresearch.gov/financial-stress-index/data/fsi.csv'))
  const col = need(head.indexOf(column), `OFR column ${column}`)
  return rows.map(r => ({ date: r[0], value: num(r[col]) }))
}

async function irates({ file, key, resample }, ctx) {
  const j = JSON.parse(await ctx.get(`https://irates.today/${file}`))
  const values = need(j.series?.[key], `irates.today series ${key}`)
  const rows = j.dates.map((date, i) => ({ date, value: num(values[i]) })).filter(r => r.value !== null)
  return resample === 'weekly' ? lastPerCompletedWeek(rows, ctx.today) : rows
}

async function bls({ series }, ctx) {
  const last = Number(ctx.today.slice(0, 4)), out = []
  // The keyless API covers at most ten years per request.
  for (let y = Number(ctx.since.slice(0, 4)); y <= last; y += 10) {
    const j = JSON.parse(await ctx.get('https://api.bls.gov/publicAPI/v1/timeseries/data/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seriesid: [series], startyear: String(y), endyear: String(Math.min(y + 9, last)) }),
    }))
    if (j.status !== 'REQUEST_SUCCEEDED') throw new Error(`BLS: ${String(j.message?.[0] ?? j.status).slice(0, 160)}`)
    for (const r of j.Results.series[0].data) if (/^M(0\d|1[0-2])$/.test(r.period)) out.push({ date: `${r.year}-${r.period.slice(1)}-01`, value: num(r.value) })
  }
  return out
}

async function bea({ table, line }, ctx) {
  const key = requireKey(ctx.env, 'BEA_API_KEY')
  const j = JSON.parse(await ctx.get(`https://apps.bea.gov/api/data/?UserID=${key}&method=GetData&DatasetName=NIPA&TableName=${table}&Frequency=M&Year=${yearsFrom(ctx).join(',')}&ResultFormat=JSON`))
  const error = j.BEAAPI?.Error ?? j.BEAAPI?.Results?.Error
  if (error) throw new Error(`BEA: ${String(error.APIErrorDescription).slice(0, 160)}`)
  return need(j.BEAAPI?.Results?.Data, 'BEA data').filter(r => r.LineNumber === String(line)).map(r => ({ date: `${r.TimePeriod.slice(0, 4)}-${r.TimePeriod.slice(5)}-01`, value: num(r.DataValue) }))
}

// Yearly blocks: a row of months, then "Country" and the years, then one row per holder.
async function tic({ holder, recent_name }, ctx) {
  const out = []
  let months = null, dates = null
  for (const line of (await ctx.get('https://ticdata.treasury.gov/Publish/mfhhis01.txt')).split(/\r?\n/)) {
    const cells = line.split('\t').map(c => c.replace(/"/g, '').trim())
    const values = cells.slice(1)
    if (!cells[0] && values.filter(c => monthNumber(c || '-') > 0).length >= 2) months = values
    else if (cells[0] === 'Country' && months) dates = values.map((y, i) => (/^\d{4}$/.test(y) && months[i] ? `${y}-${pad(monthNumber(months[i]))}-01` : null))
    else if (cells[0] === holder && dates) values.forEach((v, i) => { if (dates[i]) out.push({ date: dates[i], value: num(v) }) })
  }
  // The history file lags; this table holds the latest 13 months, with YYYY-MM column headings.
  let recent = null
  for (const line of (await ctx.get('https://ticdata.treasury.gov/Publish/slt_table5.txt')).split(/\r?\n/)) {
    const cells = line.split('\t').map(c => c.replace(/"/g, '').trim())
    if (cells[0] === 'Country') recent = cells.slice(1)
    else if (recent && cells[0] === (recent_name ?? holder)) recent.forEach((m, i) => { if (/^\d{4}-\d{2}$/.test(m)) out.push({ date: `${m}-01`, value: num(cells[i + 1]) }) })
  }
  need(out.length ? out : null, `TIC holder ${holder}`)
  return out
}

async function auctions({ term, measure }, ctx) {
  const pick = (date, cover, dealer, total) => {
    if (measure === 'bid_to_cover') return { date, value: num(cover) }
    return { date, value: num(dealer) !== null && num(total) ? (num(dealer) / num(total)) * 100 : null }
  }
  const q = new URLSearchParams({
    filter: `auction_date:gte:${ctx.since},original_security_term:eq:${term}`,
    fields: 'auction_date,inflation_index_security,floating_rate,bid_to_cover_ratio,primary_dealer_accepted,comp_accepted',
    sort: 'auction_date', 'page[size]': '1000',
  })
  const history = JSON.parse(await ctx.get(`https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/auctions_query?${q}`))
  const out = need(history.data, 'Treasury auctions')
    .filter(r => r.inflation_index_security !== 'Yes' && r.floating_rate !== 'Yes')
    .map(r => pick(r.auction_date, r.bid_to_cover_ratio, r.primary_dealer_accepted, r.comp_accepted))
  // Fiscal Data stopped updating in October 2026, so recent results come from TreasuryDirect.
  const type = term === '30-Year' || term === '20-Year' ? 'Bond' : 'Note'
  for (const r of JSON.parse(await ctx.get(`https://www.treasurydirect.gov/TA_WS/securities/auctioned?format=json&days=180&type=${type}`))) {
    if (r.originalSecurityTerm !== term || r.inflationProtected === 'Yes' || r.floatingRate === 'Yes') continue
    out.push(pick(need(r.competitiveAuctionCloseDate, 'TreasuryDirect auction date').slice(0, 10), r.bidToCoverRatio, r.primaryDealersCompetitiveParAwarded, r.subtotalCompetitiveParAwardedInsideOfOfferingAmount))
  }
  return out
}

// A currency's value against a weighted basket, 100 on the first day. Always worked out from
// params.start, so values never depend on how far back one run looks. Weight blocks apply from their date on.
async function ecb_basket({ base, start, weights }, ctx) {
  const quotes = [...new Set(weights.flatMap(w => Object.keys(w.values)))].sort()
  const j = JSON.parse(await ctx.get(`https://api.frankfurter.app/${start}..${ctx.today}?from=${base}&to=${quotes.join(',')}`))
  const days = Object.entries(need(j.rates, 'ECB rates')).filter(([d]) => d >= start).sort(([a], [b]) => (a < b ? -1 : 1))
  let level = 100
  return days.map(([date, now], i) => {
    if (i > 0) {
      const { values } = weights.findLast(w => w.from <= date), before = days[i - 1][1]
      const missing = Object.keys(values).filter(q => !(now[q] > 0 && before[q] > 0))
      if (missing.length) throw new Error(`ECB rate missing for ${missing.join(', ')} on ${date}`)
      const total = Object.values(values).reduce((a, b) => a + b, 0)
      level *= Math.exp(Object.entries(values).reduce((s, [q, w]) => s + w * Math.log(now[q] / before[q]), 0) / total)
    }
    return { date, value: Math.round(level * 10000) / 10000 }
  })
}

// ECB yield curves. G_N_A is AAA-rated euro-area governments; SR is the spot rate.
async function ecb_yield({ curve, tenor }, ctx) {
  const [head, ...rows] = parseCsv(await ctx.get(`https://data-api.ecb.europa.eu/service/data/YC/B.U2.EUR.4F.${curve}.SV_C_YM.SR_${tenor}?format=csvdata&detail=dataonly&startPeriod=${ctx.since}`))
  const d = need(head.indexOf('TIME_PERIOD'), 'ECB date column'), v = need(head.indexOf('OBS_VALUE'), 'ECB value column')
  return rows.map(r => ({ date: r[d], value: num(r[v]) }))
}

// Reads one numeric column and the date column of a little-endian Stata file (format 118).
const STATA_TYPES = { 65526: ['readDoubleLE', 8, 8.9e307], 65527: ['readFloatLE', 4, 1.7e38], 65528: ['readInt32LE', 4, 2147483620], 65529: ['readInt16LE', 2, 32740], 65530: ['readInt8', 1, 100] }
export function readStata(buf, column) {
  const section = name => {
    const start = need(buf.indexOf(`<${name}>`), `Stata ${name}`) + name.length + 2
    return buf.subarray(start)
  }
  if (section('release').toString('latin1', 0, 3) !== '118' || section('byteorder').toString('latin1', 0, 3) !== 'LSF') throw new Error('unexpected Stata file format')
  const count = section('K').readUInt16LE(0), total = Number(section('N').readBigUInt64LE(0))
  const types = Array.from({ length: count }, (_, i) => section('variable_types').readUInt16LE(i * 2))
  const names = Array.from({ length: count }, (_, i) => section('varnames').subarray(i * 129, (i + 1) * 129).toString('utf8').split('\0')[0])
  const offsets = []
  const width = types.reduce((at, t) => { offsets.push(at); return at + (STATA_TYPES[t]?.[1] ?? t) }, 0)
  const data = section('data')
  const cell = name => {
    const i = need(names.indexOf(name), `Stata column ${name}`), [method, , missing] = need(STATA_TYPES[types[i]], `number in Stata column ${name}`)
    return row => { const v = data[method](row * width + offsets[i]); return v > missing ? null : v }
  }
  const date = cell('date'), value = cell(column)
  return Array.from({ length: total }, (_, r) => ({ date: new Date(Date.UTC(1960, 0, 1) + date(r) * 86400000).toISOString().slice(0, 10), value: value(r) }))
}

// Caldara-Iacoviello geopolitical risk index: one file with the full daily history, replaced on Mondays.
async function gpr({ column }, ctx) {
  const rows = readStata(await ctx.get('https://www.matteoiacoviello.com/gpr_files/data_gpr_daily_recent.dta', { binary: true }), column)
  return rows.map(({ date, value }) => ({ date, value: value === null ? null : Math.round(value * 100) / 100 }))
}

// IMF reserve composition. Quarters are dated to their last day.
async function imf_cofer({ key }, ctx) {
  const xml = await ctx.get(`https://api.imf.org/external/sdmx/2.1/data/IMF.STA,COFER/${key}?startPeriod=${ctx.since.slice(0, 4)}`)
  const rows = [...xml.matchAll(/<Obs\s([^>]*)>/g)].map(([, a]) => ({ period: a.match(/TIME_PERIOD="(\d{4})-Q([1-4])"/), value: num(a.match(/OBS_VALUE="([^"]*)"/)?.[1]) }))
  if (!rows.length || rows.some(r => !r.period)) throw new Error('IMF quarters not found; the source may have changed its format')
  return rows.map(({ period: [, y, q], value }) => ({ date: `${y}-${['03-31', '06-30', '09-30', '12-31'][q - 1]}`, value: value === null ? null : Math.round(value * 1000) / 1000 }))
}

async function boj({ db, code }, ctx) {
  const j = JSON.parse(await ctx.get(`https://www.stat-search.boj.or.jp/api/v1/getDataCode?format=json&lang=en&db=${db}&code=${code}&startDate=${ctx.since.slice(0, 7).replace('-', '')}`))
  const { SURVEY_DATES: dates, VALUES: values } = need(j.RESULTSET?.[0]?.VALUES, 'Bank of Japan data')
  if (j.NEXTPOSITION) throw new Error('the Bank of Japan sent only part of the data')
  return dates.map((d, i) => ({ date: String(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), value: num(values[i]) }))
}

// Median projection for the end of the next calendar year, from each quarterly projections page.
async function fed_projections(_, ctx) {
  const site = 'https://www.federalreserve.gov/monetarypolicy/'
  const pages = [...new Set((await ctx.get(`${site}fomccalendars.htm`)).match(/fomcprojtabl\d{8}\.htm/g))]
  if (!pages.length) throw new Error('Fed projection links not found; the source may have changed its format')
  const rows = []
  for (const page of pages) {
    const [, y, m, d] = page.match(/(\d{4})(\d\d)(\d\d)/), date = `${y}-${m}-${d}`
    if (date < ctx.since) continue
    const cells = (await ctx.get(site + page)).replace(/<[^>]*>/g, '|').replace(/\s+/g, ' ').split('|').map(c => c.trim()).filter(Boolean)
    const first = need(cells.findIndex(c => /^20\d\d$/.test(c)), 'Fed projection years'), rate = need(cells.indexOf('Federal funds rate'), 'Fed projected rate')
    const at = cells.slice(first, cells.findIndex((c, i) => i > first && !/^20\d\d$/.test(c))).indexOf(String(Number(y) + 1))
    rows.push({ date, value: need(num(cells[rate + 1 + need(at, 'next year')]) ?? undefined, 'Fed projected rate') })
  }
  return rows
}

// One filed amount as a share of another, summed over a fixed list of companies. Filings give the
// fourth quarter only inside the full year, so it is the year minus the first nine months.
export function quarterAmounts(facts) {
  const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000, isQuarter = (a, b) => days(a, b) > 80 && days(a, b) < 100
  const byStart = {}, out = new Map()
  for (const { start, end, val } of facts) (byStart[start] ??= {})[end] = val
  for (const [start, ends] of Object.entries(byStart)) for (const end in ends) if (isQuarter(start, end)) out.set(end, ends[end])
  for (const [start, ends] of Object.entries(byStart)) for (const end in ends) {
    if (days(start, end) < 350 || days(start, end) > 380 || out.has(end)) continue
    const nineMonths = Object.keys(ends).find(e => e < end && isQuarter(e, end))
    if (nineMonths) out.set(end, ends[end] - ends[nineMonths])
  }
  return out
}
async function sec_share({ part, whole, companies }, ctx) {
  const filed = []
  for (const c of companies) {
    const amounts = async tag => quarterAmounts(need(JSON.parse(await ctx.get(`https://data.sec.gov/api/xbrl/companyconcept/CIK${c.padStart(10, '0')}/us-gaap/${tag}.json`)).units?.USD, `${tag} for company ${c}`))
    filed.push([await amounts(part), await amounts(whole)])
  }
  const sum = (i, end) => filed.reduce((t, f) => t + f[i].get(end), 0)
  return [...filed[0][1].keys()].filter(end => filed.every(([p, w]) => p.has(end) && w.has(end)))
    .map(date => ({ date, value: Math.round((1e5 * sum(0, date)) / sum(1, date)) / 1e3 }))
}

export const ADAPTERS = { treasury, nyfed, fed_kim_wright, fed_ddp, eia, mof_japan, boe, ecb_fx, cftc_tff, cboe, tradier, ofr, irates, bls, bea, tic, auctions, nyfed_hhdc, ecb_yield, gpr, ecb_basket, imf_cofer, boj, fed_projections, sec_share }

export async function fetchSeries(series, ctx) {
  const rows = await ADAPTERS[series.adapter](series.params, ctx)
  const byDate = new Map(), start = series.params.start ?? ctx.since, since = start > ctx.since ? start : ctx.since // "start" skips unusable early history
  for (const { date, value } of rows) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`unexpected date "${String(date).slice(0, 20)}"`)
    if (value !== null && Number.isFinite(value) && date >= since && date <= ctx.today) byDate.set(date, value)
  }
  return [...byDate].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, value]) => ({ date, value }))
}
