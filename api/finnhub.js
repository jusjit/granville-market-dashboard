// Two proxies in one function to stay within Vercel's 12-function limit.
// /api/fred is rewritten here (vercel.json) and recognised by its `series` parameter.
export default function handler(req, res) {
  return req.query.series ? fredHandler(req, res) : finnhubHandler(req, res)
}

async function finnhubHandler(req, res) {
  const { symbols } = req.query
  if (!symbols) return res.status(400).json({ error: 'symbols query param required' })
  const key = process.env.FINNHUB_KEY
  if (!key) return res.status(500).json({ error: 'FINNHUB_KEY not configured' })
  const tickers = symbols.split(',').map(s => s.trim()).filter(Boolean)
  try {
    const results = await Promise.all(
      tickers.map(async (symbol) => {
        const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${key}`)
        if (!r.ok) return { symbol, error: `Finnhub ${r.status}` }
        const data = await r.json()
        if (data.c == null || data.c === 0) return { symbol, error: `No data for ${symbol}` }
        return { symbol, price: data.c, prevClose: data.pc, pctChange: data.dp }
      })
    )
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30')
    return res.status(200).json(results)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}

async function fredHandler(req, res) {
  const { series } = req.query
  if (!series) return res.status(400).json({ error: 'series query param required' })
  const key = process.env.FRED_KEY
  if (!key) return res.status(500).json({ error: 'FRED_KEY not configured' })
  const seriesIds = series.split(',').map(s => s.trim()).filter(Boolean)
  try {
    const results = await Promise.all(
      seriesIds.map(async (id) => {
        const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&sort_order=desc&limit=2&file_type=json`
        const r = await fetch(url)
        if (!r.ok) return { id, error: `FRED ${r.status}` }
        const data = await r.json()
        const obs = data.observations?.filter(o => o.value !== '.')
        if (!obs?.length) return { id, error: `No data for ${id}` }
        return { id, observations: obs.map(o => ({ date: o.date, value: parseFloat(o.value) })) }
      })
    )
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600')
    return res.status(200).json(results)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
