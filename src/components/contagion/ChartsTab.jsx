import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { contagionPost, episodes, fmt, fmtDate, niceTicks, nodeState, withUnits } from '../../lib/contagion'
import { Pills } from './parts'
import { CARD, INPUT, SUMMARY } from './styles'
import { useLines } from './useLines'

const DAY = 86400000
const ms = iso => Date.parse(`${iso}T00:00:00Z`)
const iso = t => new Date(t).toISOString().slice(0, 10)
const RANGES = [['1', '1 year'], ['3', '3 years'], ['10', '10 years'], ['all', 'All']]
const LEVELS = ['watch', 'stress', 'break']
const byName = list => Object.values(list).sort((a, b) => a.name.localeCompare(b.name))

function NoteForm({ board, onSaved }) {
  const blank = { date: board.today, title: '', source_url: '', note: '', node_id: '' }
  const [form, setForm] = useState(blank), [message, setMessage] = useState(null), [saving, setSaving] = useState(false)
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))
  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await contagionPost('annotate', form)
      setForm(blank)
      setMessage({ ok: true, text: 'Note saved.' })
      onSaved()
    } catch (err) { setMessage({ ok: false, text: err.message }) }
    setSaving(false)
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <label className="text-[11px] text-slate-400">Date<input required type="date" max={board.today} className={INPUT} value={form.date} onChange={set('date')} /></label>
      <label className="text-[11px] text-slate-400">Applies to
        <select className={INPUT} value={form.node_id} onChange={set('node_id')}>
          <option value="">Every chart</option>
          {byName(board.registry.nodes).map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
        </select>
      </label>
      <label className="text-[11px] text-slate-400 sm:col-span-2">Title<input required maxLength={200} className={INPUT} value={form.title} onChange={set('title')} /></label>
      <label className="text-[11px] text-slate-400 sm:col-span-2">Source web address<input required type="url" placeholder="https://" className={INPUT} value={form.source_url} onChange={set('source_url')} /></label>
      <label className="text-[11px] text-slate-400 sm:col-span-2">Detail (optional)<input maxLength={1000} className={INPUT} value={form.note} onChange={set('note')} /></label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={saving} className="rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save note'}</button>
        {message && <span role="status" className={`text-xs ${message.ok ? 'text-emerald-400' : 'text-red-400'}`}>{message.text}</span>}
      </div>
    </form>
  )
}

function Notes({ board, notes, onReload }) {
  const [error, setError] = useState(null)
  async function hide(id) {
    try { await contagionPost('hide-note', { id }); setError(null); onReload() } catch (e) { setError(e.message) }
  }
  return (
    <div className={`${CARD} p-4`}>
      <h4 className="text-xs font-semibold text-slate-400">Your notes for this chart</h4>
      {notes.length === 0 && <p className="mt-1 text-sm text-slate-500">None yet.</p>}
      <ul className="divide-y divide-slate-800">
        {notes.map(n => (
          <li key={n.id} className="py-2 text-sm text-slate-300">
            <span className="text-[11px] text-slate-500">{fmtDate(n.date)}</span> {n.title}
            {n.note && <p className="text-xs text-slate-400">{n.note}</p>}
            <p className="flex gap-4 text-xs">
              <a href={n.source_url} target="_blank" rel="noopener noreferrer" className="py-1 text-indigo-300 underline">Source</a>
              <button type="button" onClick={() => hide(n.id)} className="py-1 text-slate-500 underline">Hide this note</button>
            </p>
          </li>
        ))}
      </ul>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <details><summary className={SUMMARY}>Add a note</summary><div className="mt-2"><NoteForm board={board} onSaved={onReload} /></div></details>
    </div>
  )
}

function ChartTip({ active, payload, units, shaded, notes }) {
  if (!active || !payload?.length) return null
  const { t, v } = payload[0].payload
  return (
    <div className="max-w-56 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-400">
      <p className="text-sm font-semibold text-slate-100">{withUnits(v, units)}</p>
      <p>{fmtDate(iso(t))}</p>
      {shaded.filter(e => ms(e.start) <= t && t <= ms(e.end)).map(e => <p key={e.name}>{e.name}</p>)}
      {notes.filter(n => Math.abs(ms(n.date) - t) <= 2 * DAY).map(n => <p key={n.id} className="text-slate-200">{n.title}</p>)}
    </div>
  )
}

function Chart({ data, units, levels, shaded, notes }) {
  const first = data[0].t, last = data.at(-1).t, values = data.map(p => p.v)
  const ticks = niceTicks(Math.min(...values), Math.max(...values)), lo = ticks[0], hi = ticks.at(-1)
  const short = last - first < 500 * DAY
  const tick = t => new Date(t).toLocaleDateString('en-US', { month: 'short', ...(short ? { day: 'numeric' } : { year: 'numeric' }), timeZone: 'UTC' })
  return (
    <div className="mt-3 h-72 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 44, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#1e293b" vertical={false} />
          {shaded.map(e => <ReferenceArea key={e.name} x1={Math.max(ms(e.start), first)} x2={Math.min(ms(e.end), last)} fill="#94a3b8" fillOpacity={0.15} />)}
          <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={tick} minTickGap={40} tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#475569" />
          <YAxis domain={[lo, hi]} ticks={ticks} interval={0} tickFormatter={fmt} width={48} tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="none" />
          {levels.filter(c => c.value >= lo && c.value <= hi).map(c => (
            <ReferenceLine key={`${c.level}${c.value}`} y={c.value} stroke={nodeState(c.level).color} strokeOpacity={0.7} label={{ value: nodeState(c.level).label, position: 'right', fill: '#cbd5e1', fontSize: 11 }} />
          ))}
          {notes.filter(n => ms(n.date) >= first && ms(n.date) <= last).map(n => <ReferenceLine key={n.id} x={ms(n.date)} stroke="#e2e8f0" label={{ value: '●', position: 'top', fill: '#e2e8f0', fontSize: 10 }} />)}
          <Tooltip content={<ChartTip units={units} shaded={shaded} notes={notes} />} cursor={{ stroke: '#64748b' }} />
          <Line dataKey="v" type="linear" stroke="#338ced" strokeWidth={2} dot={data.length === 1} activeDot={{ r: 4, stroke: '#0f172a', strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function ChartsTab({ board, chartId, onChart, onReload }) {
  const { registry, states, today, annotations } = board
  const [range, setRange] = useState('3'), [focus, setFocus] = useState(null)
  const raw = chartId.startsWith('series:') ? registry.series[chartId.slice(7)] : null
  const item = raw ?? registry.indicators[chartId]
  const { lines, error } = useLines([chartId], { to: today })
  const line = lines?.[chartId]
  const all = useMemo(() => episodes(registry, today), [registry, today])

  const end = ms(today)
  const from = focus ? ms(focus.start) - 60 * DAY : range === 'all' ? 0 : end - Number(range) * 365.25 * DAY
  const to = focus ? Math.min(ms(focus.end) + 60 * DAY, end) : end
  const data = useMemo(() => (line ? line.dates.map((d, i) => ({ t: ms(d), v: line.values[i] })).filter(p => p.t >= from && p.t <= to) : []), [line, from, to])
  const shaded = data.length ? all.filter(e => ms(e.end) >= data[0].t && ms(e.start) <= data.at(-1).t) : []
  const users = new Set(Object.values(registry.nodes).filter(n => n.indicators.some(i => i.id === chartId)).map(n => n.id))
  const notes = annotations.filter(a => !a.node_id || users.has(a.node_id))
  const levels = raw ? [] : Object.values(states.indicator[chartId]?.thresholds ?? {}).flatMap(side => LEVELS.map(level => ({ level, value: side[level] }))).filter(c => c.value != null)

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-[11px] text-slate-400">Chart
          <select className={INPUT} value={chartId} onChange={e => onChart(e.target.value)}>
            <optgroup label="Indicators">{byName(registry.indicators).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</optgroup>
            <optgroup label="Raw data">{byName(registry.series).map(s => <option key={s.id} value={`series:${s.id}`}>{s.name}</option>)}</optgroup>
          </select>
        </label>
        <Pills label="Range" value={focus ? null : range} onChange={r => { setFocus(null); setRange(r) }} options={RANGES} />
      </div>

      <div className={`${CARD} p-4`}>
        <h3 className="text-sm font-semibold text-slate-100">{item.name} <span className="font-normal text-slate-500">({item.units})</span></h3>
        {line?.values.length > 0 && <p className="text-xs text-slate-400">Latest: {withUnits(line.values.at(-1), item.units)} on {fmtDate(line.dates.at(-1))}</p>}
        {error && <p className="py-16 text-center text-sm text-red-400">This chart could not be loaded: {error}</p>}
        {!error && !line && <p className="animate-pulse py-16 text-center text-sm text-slate-500">Loading…</p>}
        {line && data.length === 0 && <p className="py-16 text-center text-sm text-slate-500">{line.values.length ? `No values in this period. History starts ${fmtDate(line.dates[0])}.` : 'No values stored yet.'}</p>}
        {data.length > 0 && <Chart data={data} units={item.units} levels={levels} shaded={shaded} notes={notes} />}
        {levels.length > 0 && (
          <p className="mt-2 text-[11px] text-slate-500">
            {board.replay ? 'Levels on this date' : 'Today’s levels'}: {levels.map(c => `${c.level} ${withUnits(c.value, item.units)}`).join(', ')}.
            {registry.indicators[chartId].history && ' Earlier states used the levels known at the time.'}
          </p>
        )}
        {item.quality_notes && <p className="mt-1 text-[11px] text-slate-500">{item.quality_notes}</p>}
        {(raw ? [raw] : item.inputs.map(i => registry.series[i.series])).map(s => <p key={s.id} className="mt-1 text-[11px] text-slate-500">Source: {s.source}. {s.license_note}</p>)}
        {data.length > 0 && (
          <details>
            <summary className={SUMMARY}>Show the last {Math.min(30, data.length)} values</summary>
            <table className="w-full max-w-xs text-xs text-slate-300">
              <tbody>{data.slice(-30).reverse().map(p => <tr key={p.t} className="border-t border-slate-800"><td className="py-1">{fmtDate(iso(p.t))}</td><td className="py-1 text-right tabular-nums">{withUnits(p.v, item.units)}</td></tr>)}</tbody>
            </table>
          </details>
        )}
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-slate-400">Shaded episodes (select one to zoom in)</h4>
        <Pills label="Episode" value={focus?.name} onChange={name => setFocus(focus?.name === name ? null : all.find(e => e.name === name))} options={all.map(e => [e.name, e.name])} />
        {focus && <p className="mt-2 text-xs text-slate-400">{fmtDate(focus.start)} to {focus.ongoing ? 'now' : fmtDate(focus.end)}. {focus.note}</p>}
      </div>

      <Notes board={board} notes={notes} onReload={onReload} />
    </div>
  )
}
