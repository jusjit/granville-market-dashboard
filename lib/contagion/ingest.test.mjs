import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync } from 'node:zlib'
import { createHttp, fetchSeries, lastPerCompletedWeek, num, parseCsv, readSheet, quarterAmounts } from './adapters.mjs'
import { annotationRow, healthReport, manualRow, planRows, runIngest } from './ingest.mjs'
import registry from './registry.mjs'

const ctx = (files, extra = {}) => ({
  since: '2026-01-01', today: '2026-12-27', now: new Date('2026-12-27T20:00:00Z'), env: { EIA_API_KEY: 'k', BEA_API_KEY: 'k', TRADIER_KEY: 'k' },
  get: async (url, options) => {
    const hit = Object.entries(files).find(([part]) => url.includes(part))
    if (!hit) throw new Error(`no fixture for ${url}`)
    return typeof hit[1] === 'function' ? hit[1](url, options) : hit[1]
  }, ...extra,
})
const run = (adapter, params, files, extra) => fetchSeries({ adapter, params }, ctx(files, extra))
const response = (status, body, headers = {}) => ({ ok: status < 400, status, text: async () => body, headers: new Headers(headers) })

test('CSV and number parsing', () => {
  assert.deepEqual(parseCsv('\uFEFFa,"b, c",,"d ""x"""\r\n\r\n1,2,3,4\n'), [['a', 'b, c', '', 'd "x"'], ['1', '2', '3', '4']])
  assert.equal(num('1,234.5'), 1234.5)
  for (const missing of ['', ' ', 'NA', '-', '.', null, undefined]) assert.equal(num(missing), null)
})

test('missing values are dropped, never carried forward', async () => {
  const rows = await run('fed_kim_wright', { column: 'X' }, { feds200533: 'Notes\nDate,X\n2026-01-02,1.5\n2026-01-05,NA\n2026-01-06,1.7\n' })
  assert.deepEqual(rows, [{ date: '2026-01-02', value: 1.5 }, { date: '2026-01-06', value: 1.7 }])
})

test('Treasury matches tenor whatever the case, and an empty new-year file is fine', async () => {
  const files = { 'csv/2026/': 'Date,"1 Mo","10 YR"\n12/24/2026,4.1,5.04\n01/02/2026,4.0,4.9\n', 'csv/2027/': '' }
  assert.deepEqual(await run('treasury', { curve: 'nominal', tenor: '10 Yr' }, files, { today: '2027-01-01' }),
    [{ date: '2026-01-02', value: 4.9 }, { date: '2026-12-24', value: 5.04 }])
})

test('a renamed column is an error, not silence', async () => {
  await assert.rejects(run('ofr', { column: 'Credit' }, { 'fsi.csv': 'Date,Other\n2026-01-02,1\n' }), /Credit not found/)
})

test('Fed downloads fall back to the predecessor column by date', async () => {
  const rows = await run('fed_ddp', { release: 'PRATES', package: 'p', columns: ['NEW', 'OLD'] }, { PRATES: '"Unit:",a,b\n"Time Period",OLD,NEW\n2026-01-02,1.5,\n2026-01-03,,2.5\n' })
  assert.deepEqual(rows.map(r => r.value), [1.5, 2.5])
})

test('EIA reads further pages only as far back as needed', async () => {
  const pages = { 0: [['2026-12-22', 3], ['2026-06-01', 2]], 2: [['2026-01-05', 1], ['2025-12-31', 9]], 4: [['2025-01-01', 9]] }
  const seen = []
  const rows = await run('eia', { series: 'X', frequency: 'D' }, { eia: url => {
    const offset = Number(new URL(url).searchParams.get('offset'))
    seen.push(offset)
    return JSON.stringify({ response: { total: '5', data: pages[offset].map(([period, value]) => ({ period, value })) } })
  } })
  assert.deepEqual(rows.map(r => r.value), [1, 2, 3])
  assert.deepEqual(seen, [0, 2])
})

test('repo operations on one day are added together', async () => {
  const op = (operationDate, totalAmtAccepted) => ({ operationDate, totalAmtAccepted, auctionStatus: 'Results' })
  const rows = await run('nyfed', { operation: 'repo', field: 'totalAmtAccepted', divide_by: 1e9 }, { rp: JSON.stringify({ repo: { operations: [op('2026-03-02', 5e9), op('2026-03-02', 2e9), op('2026-03-03', 0)] } }) })
  assert.deepEqual(rows, [{ date: '2026-03-02', value: 7 }, { date: '2026-03-03', value: 0 }])
})

test('futures short position uses each contract size', async () => {
  const row = (code, long, short) => ({ report_date_as_yyyy_mm_dd: '2026-12-15T00:00:00.000', cftc_contract_market_code: code, lev_money_positions_long: long, lev_money_positions_short: short })
  const rows = await run('cftc_tff', { codes: ['042601', '043602'], group: 'lev_money', measure: 'net_short_face' }, { cftc: JSON.stringify([row('042601', '0', '10000'), row('043602', '5000', '15000')]) })
  assert.deepEqual(rows, [{ date: '2026-12-15', value: 3 }])
})

test('an unfinished session is not stored as a close', async () => {
  const files = { tradier: JSON.stringify({ history: { day: [{ date: '2026-12-23', close: 1 }, { date: '2026-12-24', close: 2 }] } }) }
  const at = now => run('tradier', { symbol: 'X' }, files, { today: '2026-12-24', now: new Date(now) })
  assert.equal((await at('2026-12-24T18:00:00Z')).length, 1)
  assert.equal((await at('2026-12-24T22:00:00Z')).length, 2)
})

test('weekly resampling waits for the week to finish', () => {
  const rows = ['2026-12-11', '2026-12-14', '2026-12-18', '2026-12-21'].map((date, value) => ({ date, value }))
  assert.deepEqual(lastPerCompletedWeek(rows, '2026-12-23').map(r => r.date), ['2026-12-11', '2026-12-18'])
})

test('TIC reads the yearly blocks and lets the current table win', async () => {
  const files = {
    mfhhis01: '\tDec\tNov\nCountry\t2026\t2026\n\t------\t------\nJapan\t10\t9\n',
    slt_table5: 'Country\t2026-12\nJapan\t11\n',
  }
  assert.deepEqual(await run('tic', { holder: 'Japan' }, files), [{ date: '2026-11-01', value: 9 }, { date: '2026-12-01', value: 11 }])
})

test('auctions join both Treasury sources and leave out TIPS', async () => {
  const files = {
    fiscaldata: JSON.stringify({ data: [
      { auction_date: '2026-10-07', inflation_index_security: 'No', floating_rate: 'No', primary_dealer_accepted: '10', comp_accepted: '100' },
      { auction_date: '2026-09-17', inflation_index_security: 'Yes', floating_rate: 'No', primary_dealer_accepted: '50', comp_accepted: '100' }] }),
    treasurydirect: JSON.stringify([
      { competitiveAuctionCloseDate: '2026-12-08T00:00:00', originalSecurityTerm: '10-Year', inflationProtected: 'No', floatingRate: 'No', primaryDealersCompetitiveParAwarded: '4', subtotalCompetitiveParAwardedInsideOfOfferingAmount: '100' }]),
  }
  assert.deepEqual(await run('auctions', { term: '10-Year', measure: 'dealer_share' }, files), [{ date: '2026-10-07', value: 10 }, { date: '2026-12-08', value: 4 }])
})

test('requests retry on busy or empty answers, are cached, and never leak keys', async () => {
  const replies = [response(503, ''), response(200, ''), response(200, 'data')]
  let calls = 0
  const get = createHttp({ fetchImpl: async () => replies[calls++], retryDelays: [0, 0, 0] })
  assert.equal(await get('https://x.test/a'), 'data')
  assert.equal(await get('https://x.test/a'), 'data')
  assert.equal(calls, 3)
  let refused = 0
  const blocked = createHttp({ fetchImpl: async () => { refused++; return response(403, 'no') }, retryDelays: [0, 0] })
  await assert.rejects(blocked('https://x.test/a?api_key=SECRET'), e => !e.message.includes('SECRET') && /x\.test returned HTTP 403/.test(e.message))
  assert.equal(refused, 1)
})

const daily = { id: 's', source: 'src', expected_lag_days: 7, revised: false }

test('first load estimates release dates; later rows use the day they were seen', () => {
  const first = planRows(daily, [{ date: '2026-12-01', value: 1 }, { date: '2026-12-26', value: 2 }], new Map(), '2026-12-27')
  assert.deepEqual(first.map(r => [r.released_at, r.quality_flag]), [['2026-12-08', 'backfill'], ['2026-12-27', 'backfill']])
  const later = planRows(daily, [{ date: '2026-12-01', value: 1 }, { date: '2026-12-02', value: 5 }, { date: '2026-12-26', value: 3 }], new Map([['2026-12-01', 1], ['2026-12-26', 2]]), '2026-12-28')
  assert.deepEqual(later.map(r => [r.date, r.quality_flag, r.released_at]), [['2026-12-02', 'ok', '2026-12-28'], ['2026-12-26', 'revised', '2026-12-28']])
})

test('one failing source does not stop the others, and both are logged', async () => {
  const saved = { contagion_observations: [], contagion_job_log: [] }
  const db = { select: async () => [], rpc: async () => [], insert: async (t, rows) => { saved[t].push(...rows) } }
  const reg = { series: {
    good: { ...daily, id: 'good', adapter: 'ofr', params: { column: 'Credit' } },
    bad: { ...daily, id: 'bad', adapter: 'cboe', params: { symbol: 'X' } },
    hand: { ...daily, id: 'hand', adapter: 'manual' } } }
  const http = async url => { if (url.includes('cboe')) throw new Error('cboe returned HTTP 500'); return 'Date,Credit\n2026-12-23,1\n' }
  const { results } = await runIngest({ registry: reg, db, env: {}, http, today: '2026-12-27' })
  assert.deepEqual(Object.fromEntries(results.map(r => [r.series_id, r.status])), { good: 'ok', bad: 'error' })
  assert.equal(saved.contagion_observations.length, 1)
  assert.equal(saved.contagion_job_log.length, 2)
})

test('staleness follows each series own limit', () => {
  const reg = { series: { s: { ...daily, name: 'S', stale_after_days: 5, adapter: 'ofr' } } }
  const status = latest_date => healthReport(reg, latest_date ? [{ series_id: 's', latest_date }] : [], '2026-12-27')[0].status
  assert.equal(status('2026-12-22'), 'fresh')
  assert.equal(status('2026-12-21'), 'stale')
  assert.equal(status(null), 'no_data')
})

test('manual values need a manual series, real date, number and source', () => {
  const ok = { series_id: 'hyperscaler_capex_guidance', date: '2026-12-19', value: '1.25', source_url: 'https://www.boj.or.jp/x' }
  const check = change => manualRow(registry, { ...ok, ...change }, '2026-12-27')
  assert.equal(check({}).row.value, 1.25)
  assert.equal(check({ value: '0' }).row.value, 0)
  for (const bad of [{ series_id: 'vix' }, { series_id: 'nope' }, { date: '2026-12-28' }, { date: '2026-02-30' }, { value: '' }, { value: null }, { value: 'abc' }, { source_url: 'javascript:alert(1)' }, { source_url: '' }]) assert.ok(check(bad).error, JSON.stringify(bad))
  assert.ok(annotationRow(registry, { date: '2026-02-28', title: 'x', source_url: 'https://a.test', node_id: 'nope' }, '2026-12-27').error)
})

test('every automatic series names an adapter that exists', async () => {
  const { ADAPTERS } = await import('./adapters.mjs')
  for (const s of Object.values(registry.series)) if (s.adapter !== 'manual') assert.ok(ADAPTERS[s.adapter], s.id)
})

// A minimal .xlsx: compressed parts, then the index that readSheet starts from.
function xlsx(parts) {
  const local = [], index = []
  let at = 0
  for (const [name, text] of Object.entries(parts)) {
    const data = deflateRawSync(Buffer.from(text)), n = Buffer.from(name), l = Buffer.alloc(30), c = Buffer.alloc(46)
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(data.length, 18); l.writeUInt16LE(n.length, 26)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42)
    local.push(l, n, data); index.push(c, n)
    at += 30 + n.length + data.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(index.length / 2, 10); end.writeUInt32LE(at, 16)
  return Buffer.concat([...local, ...index, end])
}
const report = xlsx({
  'xl/workbook.xml': '<sheets><sheet name="Chart14" sheetId="1" r:id="rId1"/><sheet name="Page 14 Data" sheetId="2" r:id="rId2"/></sheets>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId2" Type="t" Target="worksheets/sheet2.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>AUTO</t></si><si><r><t>C</t></r><r><t>C</t></r></si><si><t>26:Q3</t></si></sst>',
  'xl/worksheets/sheet2.xml': '<row r="4"><c r="B4" t="s"><v>0</v></c><c r="C4" t="s"><v>1</v></c></row><row r="5"><c r="A5" t="s"><v>2</v></c><c r="B5" s="1"/><c r="C5"><v>6.87</v></c></row>',
})

test('household debt report: newest file, right column, quarter-end dates, blanks skipped', async () => {
  assert.deepEqual(readSheet(report, 'Page 14 Data')[1], { A: '26:Q3', C: '6.87' })
  assert.throws(() => readSheet(report, 'Page 99 Data'), /not found/)
  const links = ['2026q2', '2026Q3', '2025q4'].map(q => `/medialibrary/interactives/householdcredit/data/xls/hhd_c_report_${q}.xlsx`).join(' ')
  const get = async url => { if (!url.endsWith('.xlsx')) return links; assert.match(url, /2026Q3/); return report }
  const ctx = { since: '2010-01-01', today: '2026-12-27', env: {}, get }
  const fetchColumn = column => fetchSeries({ adapter: 'nyfed_hhdc', params: { sheet: 'Page 14 Data', column } }, ctx)
  assert.deepEqual(await fetchColumn('CC'), [{ date: '2026-09-30', value: 6.87 }])
  assert.deepEqual(await fetchColumn('AUTO'), [])
  await assert.rejects(fetchColumn('MORTGAGE'), /not found/)
})

test('quarterly Fed rows are dated to the first day, and "start" skips early history', async () => {
  const file = '"Unit:",a\n"Time Period",X\n2025Q4,1\n2026Q3,2\n'
  const run = extra => fetchSeries({ adapter: 'fed_ddp', params: { release: 'SLOOS', package: 'p', columns: ['X'], ...extra } }, { since: '2010-01-01', today: '2026-12-27', env: {}, get: async () => file })
  assert.deepEqual(await run(), [{ date: '2025-10-01', value: 1 }, { date: '2026-07-01', value: 2 }])
  assert.deepEqual(await run({ start: '2026-01-01' }), [{ date: '2026-07-01', value: 2 }])
})

test('geopolitical news index and ECB yields', async () => {
  const names = ['date', 'GPRD_MA7'], pad = Buffer.alloc(129 * 2)
  names.forEach((n, i) => pad.write(n, i * 129))
  const u16 = v => { const b = Buffer.alloc(2); b.writeUInt16LE(v); return b }, f32 = v => { const b = Buffer.alloc(4); b.writeFloatLE(v); return b }
  const total = Buffer.alloc(8); total.writeBigUInt64LE(2n)
  const file = Buffer.concat(['<release>118</release><byteorder>LSF</byteorder><K>', u16(2), '</K><N>', total, '</N><variable_types>', u16(65527), u16(65527), '</variable_types><varnames>', pad, '</varnames><data>',
    f32(24460), f32(145.266), f32(24461), f32(1.7014118e38), '</data>'].map(x => Buffer.from(x)))
  const ctx = { since: '2026-12-01', today: '2026-12-27', env: {}, get: async url => (url.endsWith('.dta') ? file : 'KEY,TIME_PERIOD,OBS_VALUE\nk,2026-12-23,3.2953\n') }
  assert.deepEqual(await fetchSeries({ adapter: 'gpr', params: { column: 'GPRD_MA7' } }, ctx), [{ date: '2026-12-20', value: 145.27 }]) // the second value is Stata's code for missing
  await assert.rejects(fetchSeries({ adapter: 'gpr', params: { column: 'NOPE' } }, ctx), /not found/)
  assert.deepEqual(await fetchSeries({ adapter: 'ecb_yield', params: { curve: 'G_N_A', tenor: '10Y' } }, ctx), [{ date: '2026-12-23', value: 3.2953 }])
})

test('dollar basket: weighted, independent of how far back a run looks, and stops on a missing rate', async () => {
  const rates = { '2025-12-31': { EUR: 9, JPY: 9 }, '2026-01-01': { EUR: 1, JPY: 100 }, '2026-01-02': { EUR: 1.1, JPY: 100 }, '2026-01-05': { EUR: 1.1, JPY: 110 } }
  const params = { base: 'USD', start: '2026-01-01', weights: [{ from: '2026-01-01', values: { EUR: 3, JPY: 1 } }, { from: '2026-01-05', values: { EUR: 1, JPY: 1 } }] }
  const run = (since, r = rates) => fetchSeries({ adapter: 'ecb_basket', params }, { since, today: '2026-01-06', env: {}, get: async () => JSON.stringify({ rates: r }) })
  const all = await run('2010-01-01')
  assert.deepEqual(all.map(x => x.value), [100, 107.4099, 112.6525]) // 1.1^0.75, then a further 1.1^0.5
  assert.deepEqual(await run('2026-01-05'), all.slice(2))
  await assert.rejects(run('2010-01-01', { ...rates, '2026-01-05': { EUR: 1.1 } }), /missing for JPY/)
})

test('IMF reserve shares are dated to the end of the quarter', async () => {
  const run = body => fetchSeries({ adapter: 'imf_cofer', params: { key: 'K' } }, { since: '2010-01-01', today: '2026-12-27', env: {}, get: async () => body })
  assert.deepEqual(await run('<Series X="1"><Obs TIME_PERIOD="2026-Q1" OBS_VALUE="57.21234"/><Obs OBS_VALUE="56.8" TIME_PERIOD="2026-Q2"/></Series>'), [{ date: '2026-03-31', value: 57.212 }, { date: '2026-06-30', value: 56.8 }])
  await assert.rejects(run('<html>maintenance</html>'), /not found/)
})

const fetchWith = (adapter, params, pages, since = '2010-01-01') => fetchSeries({ adapter, params }, { since, today: '2026-12-27', env: {}, get: async url => pages(url) })

test('Bank of Japan days without a rate are dropped', async () => {
  const body = next => JSON.stringify({ NEXTPOSITION: next, RESULTSET: [{ VALUES: { SURVEY_DATES: [20261221, 20261223], VALUES: [1.477, null] } }] })
  assert.deepEqual(await fetchWith('boj', { db: 'D', code: 'C' }, () => body(null)), [{ date: '2026-12-21', value: 1.477 }])
  await assert.rejects(fetchWith('boj', { db: 'D', code: 'C' }, () => body(5)), /part of the data/)
})

test('the Fed projection read is the median for the end of next year', async () => {
  const page = '<th>Median</th><th>Range</th><th>2026</th><th>2027</th><th>Longer run</th><p>the federal funds rate path</p><tr><th>Federal funds rate</th><td>4.1</td><td>4.6</td><td>3.4</td></tr>'
  const run = p => fetchWith('fed_projections', {}, url => (url.endsWith('calendars.htm') ? 'fomcprojtabl20261209.htm fomcprojtabl20251210.htm' : p), '2026-01-01')
  assert.deepEqual(await run(page), [{ date: '2026-12-09', value: 4.6 }])
  await assert.rejects(run('<th>2026</th><th>2027</th>'), /not found/)
})

test('filing shares need every company, and the fourth quarter is the year minus nine months', async () => {
  const facts = (q3, nine, year) => [['2025-07-01', '2025-09-30', q3], ['2025-01-01', '2025-09-30', nine], ['2025-01-01', '2025-12-31', year]].map(([start, end, val]) => ({ start, end, val }))
  assert.deepEqual([...quarterAmounts(facts(10, 30, 42))], [['2025-09-30', 10], ['2025-12-31', 12]])
  const pages = url => JSON.stringify({ units: { USD: url.includes('/P.json') ? (url.includes('CIK0000000001') ? facts(10, 30, 42) : facts(20, 40, 48).slice(0, 2)) : facts(100, 300, 400) } })
  assert.deepEqual(await fetchWith('sec_share', { part: 'P', whole: 'W', companies: ['1', '2'] }, pages), [{ date: '2025-09-30', value: 15 }])
})
