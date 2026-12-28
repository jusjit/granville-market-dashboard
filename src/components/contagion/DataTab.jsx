import { useCallback, useEffect, useState } from 'react'
import { contagionApi, contagionPost } from '../../lib/contagion'
import { INPUT } from './styles'

// Data health and manual entry for the contagion engine (private dashboard only).

const STATUS = {
  fresh: { label: 'Up to date', cls: 'text-emerald-400' },
  stale: { label: 'Stale', cls: 'text-amber-400' },
  no_data: { label: 'No data', cls: 'text-slate-500' },
}

const fmtValue = v => (v == null ? '—' : Number(v.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 4 }))

function SeriesRow({ s }) {
  const status = STATUS[s.status]
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-slate-300">{s.name}</span>
        <span className="font-mono text-sm text-slate-200 whitespace-nowrap">
          {fmtValue(s.latestValue)} <span className="text-[10px] text-slate-500">{s.units}</span>
        </span>
      </div>
      <p className="text-[11px] text-slate-500">
        <span className={status.cls}>{status.label}</span>
        {s.latestDate && ` · ${s.latestDate} (${s.ageDays}d old)`} · {s.source}
        {s.manual && ' · collected by web search or by hand'}
        {s.confidence === 'low' && ' · low confidence'}
      </p>
      {s.lastError && <p className="text-[11px] text-red-400">Last fetch failed: {s.lastError}</p>}
      {s.licenseNote && <p className="text-[10px] text-slate-600">{s.licenseNote}</p>}
    </li>
  )
}

function ManualEntry({ series, today, onSaved }) {
  const blank = { series_id: series[0]?.id ?? '', date: today, value: '', source_url: '', note: '' }
  const [form, setForm] = useState(blank)
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)
  const selected = series.find(s => s.id === form.series_id)
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await contagionPost('manual', form)
      setForm({ ...blank, series_id: form.series_id })
      setMessage({ ok: true, text: `Saved ${selected.name}.` })
      onSaved()
    } catch (err) {
      setMessage({ ok: false, text: err.message })
    }
    setSaving(false)
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="text-[11px] text-slate-400 sm:col-span-2">Series
        <select className={INPUT} value={form.series_id} onChange={set('series_id')}>
          {series.map(s => <option key={s.id} value={s.id}>{s.name} ({s.units})</option>)}
        </select>
        {selected?.qualityNotes && <span className="block mt-1 text-slate-500">{selected.qualityNotes}</span>}
      </label>
      <label className="text-[11px] text-slate-400">Date it applies to
        <input required type="date" max={today} className={INPUT} value={form.date} onChange={set('date')} />
      </label>
      <label className="text-[11px] text-slate-400">Value{selected ? ` (${selected.units})` : ''}
        <input required type="number" step="any" inputMode="decimal" className={INPUT} value={form.value} onChange={set('value')} />
      </label>
      <label className="text-[11px] text-slate-400 sm:col-span-2">Source web address
        <input required type="url" placeholder="https://" className={INPUT} value={form.source_url} onChange={set('source_url')} />
      </label>
      <label className="text-[11px] text-slate-400 sm:col-span-2">Note (optional)
        <input className={INPUT} maxLength={1000} value={form.note} onChange={set('note')} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={saving} className="rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50">
          {saving ? 'Saving…' : 'Save value'}
        </button>
        {message && <span role="status" className={`text-xs ${message.ok ? 'text-emerald-400' : 'text-red-400'}`}>{message.text}</span>}
      </div>
      <p className="text-[11px] text-slate-600 sm:col-span-2">To correct a value, save it again with the same date. The earlier entry is kept in the history.</p>
    </form>
  )
}

export default function DataTab() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(() => contagionApi().then(d => { setData(d); setError(null) }, e => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  const series = data?.series ?? []
  const problem = s => s.lastError || (s.status !== 'fresh' && !s.manual)
  const problems = series.filter(problem)
  const manual = series.filter(s => s.manual)
  const due = manual.filter(s => s.status !== 'fresh')
  const automatic = series.length - manual.length

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-4">
      {error && <p className="text-sm text-red-400">Data health could not be loaded: {error}</p>}
      {!data && !error && <p className="text-sm text-slate-500 animate-pulse">Loading data health…</p>}
      {data && (
        <>
          <p className="text-sm text-slate-200">
            {problems.length === 0
              ? `All ${automatic} automatic series are up to date.`
              : `${problems.length} of ${automatic} automatic series need attention.`}
            <span className="text-slate-500"> {manual.filter(s => s.status === 'fresh').length} of {manual.length} series collected by web search are current.</span>
          </p>
          {problems.length > 0 && <ul className="divide-y divide-slate-800">{problems.map(s => <SeriesRow key={s.id} s={s} />)}</ul>}
          {due.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400">Hand-entered values due</h3>
              <ul className="mt-1 space-y-1 text-sm text-slate-300">
                {due.map(s => <li key={s.id}>{s.name} <span className="text-[11px] text-slate-500">{s.latestDate ? `last entered for ${s.latestDate}` : 'never entered'} · {s.frequency}</span></li>)}
              </ul>
            </div>
          )}
          <details>
            <summary className="cursor-pointer text-xs text-slate-400 py-1">Enter a value by hand</summary>
            <div className="mt-3"><ManualEntry series={manual} today={data.today} onSaved={load} /></div>
          </details>
          <details>
            <summary className="cursor-pointer text-xs text-slate-400 py-1">All {series.length} series</summary>
            <ul className="mt-2 divide-y divide-slate-800">{series.map(s => <SeriesRow key={s.id} s={s} />)}</ul>
          </details>
        </>
      )}
    </div>
  )
}
