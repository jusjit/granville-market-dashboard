// Contagion Scenario Engine API (private dashboard only).
//   GET                      data health
//   GET ?view=board          config, latest states, recent changes and notes (&as_of=YYYY-MM-DD replays a past date)
//   GET ?view=episode&id=x   daily states through one past episode
//   GET ?view=lines&ids=a,b  chart lines for indicators, or raw series as series:<id> (optional &from=YYYY-MM-DD)
//   POST ?action=ingest      fetch all series, update states, then write a briefing if a reading changed (cron, Bearer SNAPSHOT_SECRET; optional &only=id,id)
//   POST ?action=manual      store a hand-entered value (signed-in browser)
//   POST ?action=annotate    store a dated note (signed-in browser)
//   POST ?action=hide-note   retire a note without deleting it (signed-in browser)
// The data includes licensed series, so this checks access itself: the public project, which
// shares this code but has no DASHBOARD_PASSWORD, always gets 401.
import { createHash, timingSafeEqual } from 'node:crypto'
import registry from '../lib/contagion/registry.mjs'
import { annotationRow, createDb, healthReport, isDate, manualRow, nyToday, runIngest } from '../lib/contagion/ingest.mjs'
import { askModel, runBriefing } from '../lib/contagion/briefing.mjs'
import { runStates, stateRows } from '../lib/contagion/states.mjs'
import { REPLAY_START } from '../lib/contagion/replay.mjs'
import { boardView, byKind, episodeView, linesView, replayBoard } from '../lib/contagion/views.mjs'

const equal = (a, b) => {
  const [x, y] = [a, b].map(v => createHash('sha256').update(String(v)).digest())
  return timingSafeEqual(x, y)
}
function isCron(req) {
  const secret = process.env.SNAPSHOT_SECRET
  return !!secret && equal(req.headers.authorization ?? '', `Bearer ${secret}`)
}
function isSignedIn(req) {
  if (process.env.CONTAGION_LOCAL_DEV === '1' && !process.env.VERCEL) return true
  const password = process.env.DASHBOARD_PASSWORD
  const cookie = (req.headers.cookie ?? '').match(/(?:^|;\s*)dashboard_auth=([^;]+)/)?.[1]
  return !!password && !!cookie && equal(cookie, createHash('sha256').update(password).digest('hex'))
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const cron = isCron(req)
  if (!cron && !isSignedIn(req)) return res.status(401).json({ error: 'Unauthorized' })
  const { action } = req.query
  const today = nyToday()

  try {
    const db = createDb({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY })
    if (req.method === 'GET') {
      const { view, ids, id, from, as_of: asOf } = req.query
      if (view === 'board' && asOf !== undefined) {
        if (!isDate(asOf) || asOf < REPLAY_START || asOf > today) return res.status(400).json({ error: `Pick a date from ${REPLAY_START} to today.` })
        return res.status(200).json(await replayBoard({ registry, db, asOf }))
      }
      if (view === 'board') return res.status(200).json(await boardView({ registry, db, today }))
      if (view === 'episode') {
        const result = await episodeView({ registry, db, id: String(id ?? ''), today })
        return res.status(result.error ? 400 : 200).json(result)
      }
      if (view === 'lines') {
        if (from !== undefined && !isDate(from)) return res.status(400).json({ error: 'Bad start date.' })
        const result = await linesView({ registry, db, ids: String(ids ?? '').split(',').filter(Boolean), from })
        return res.status(result.error ? 400 : 200).json(result)
      }
      return res.status(200).json({ today, series: healthReport(registry, await db.rpc('contagion_health'), today) })
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

    if (action === 'ingest') {
      if (!cron) return res.status(401).json({ error: 'Unauthorized' })
      const only = req.query.only ? String(req.query.only).split(',') : undefined
      const { run_id, results } = await runIngest({ registry, db, env: process.env, only, today })
      const failed = results.filter(r => r.status === 'error').map(r => ({ series: r.series_id, error: r.error }))
      const sum = k => results.reduce((n, r) => n + r[k], 0)
      const { result, events } = await runStates({ registry, db, today })
      // A failed briefing must not fail the data update. The next run picks up the same changes.
      const ask = prompt => askModel(prompt, { key: process.env.ONEMIN_KEY })
      const briefing = await runBriefing({ registry, db, states: byKind(stateRows(result)), asOf: today, ask })
        .then(b => (b.written ? b.model : 'no change'), e => { console.error('briefing', e); return `failed: ${e.message}` })
      // One source being down is normal and shows in Data health. Only a total failure is an error here.
      return res.status(results.length && failed.length === results.length ? 502 : 200)
        .json({ run_id, series: results.length, rows_new: sum('rows_new'), rows_revised: sum('rows_revised'), state_changes: events.length, briefing, failed })
    }
    if (action === 'manual' || action === 'annotate') {
      const { row, error } = (action === 'manual' ? manualRow : annotationRow)(registry, req.body, today)
      if (error) return res.status(400).json({ error })
      await db.insert(action === 'manual' ? 'contagion_observations' : 'contagion_annotations', [row])
      return res.status(201).json({ saved: row })
    }
    if (action === 'hide-note') {
      const id = Number(req.body?.id)
      if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Unknown note.' })
      await db.update('contagion_annotations', `id=eq.${id}`, { hidden: true })
      return res.status(200).json({ hidden: id })
    }
    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    console.error('contagion', e)
    return res.status(500).json({ error: e.message })
  }
}
