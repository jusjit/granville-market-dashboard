import { useEffect, useState } from 'react'
import { contagionApi, episodes, fmtDate, forkReading, isElevated, nodeState } from '../../lib/contagion'
import { Pills, StateBadge } from './parts'
import { CARD, INPUT } from './styles'

const FIRST_DATE = '2013-04-01'
const days = n => `${n} day${n === 1 ? '' : 's'}`
const RESULT = {
  early: r => `On ${days(r.lead)} before the worst day`,
  late: r => (r.lead === 0 ? 'Only on the worst day itself' : `Late, ${days(-r.lead)} after the worst day`),
  already_on: () => 'Already on before the run-up, so this proves nothing',
  missed: () => 'Missed: never reached watch',
  no_data: () => 'No data for this period',
}

function Strip({ states, dates, acute, name, onDate }) {
  const at = dates.findIndex(d => d >= acute), W = dates.length
  function open(e) {
    const box = e.currentTarget.getBoundingClientRect()
    onDate(dates[Math.min(W - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * W)))])
  }
  return (
    <svg viewBox={`0 0 ${W} 10`} preserveAspectRatio="none" className="mt-1 h-5 w-full cursor-pointer rounded-sm" onClick={open} role="img"
      aria-label={`${name}: at watch or worse on ${states.filter(isElevated).length} of ${W} weekdays`}>
      {states.map((s, i) => <rect key={dates[i]} x={i} width="1.03" height="10" fill={nodeState(s).color} opacity={isElevated(s) ? 1 : s === 'normal' ? 0.35 : 0.12}><title>{`${fmtDate(dates[i])}: ${nodeState(s).label}`}</title></rect>)}
      <line x1={at + 0.5} x2={at + 0.5} y1="0" y2="10" stroke="#ffffff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function Episode({ episode, view, registry, names, onDate }) {
  const { dates, nodes, results, window: w } = view
  const others = Object.keys(nodes).filter(id => !episode.expected.includes(id) && nodes[id].some(isElevated))
  const row = (id, note) => (
    <li key={id} className="py-2">
      <div className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="text-slate-200">{names[id].name}</span>{note && <span className="text-xs text-slate-400">{note}</span>}</div>
      <Strip states={nodes[id]} dates={dates} acute={w.acute} name={names[id].name} onDate={onDate} />
    </li>
  )
  const forks = Object.entries(view.forks).map(([id, states]) => {
    const fork = registry.forks[id], seen = {}
    states.forEach((s, i) => { const r = forkReading(fork, { state: s }); if (r.clear) { seen[r.label] ??= { first: dates[i], count: 0 }; seen[r.label].count++ } })
    return { title: fork.title, seen: Object.entries(seen) }
  }).filter(f => f.seen.length)

  return (
    <div className={`${CARD} space-y-4 p-4`}>
      <div>
        <h3 className="text-base font-semibold text-slate-100">{episode.name}</h3>
        <p className="text-sm text-slate-400">{episode.note}</p>
        <p className="mt-1 text-xs text-slate-400">White line: {episode.acute.label}, {fmtDate(w.acute)}. Tap a bar to open that day.</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{['normal', 'watch', 'stress', 'break'].map(s => <StateBadge key={s} state={s} />)}</div>
      </div>
      <div>
        <h4 className="text-xs font-semibold text-slate-400">Conditions that should have lit</h4>
        <ul className="divide-y divide-slate-800">{episode.expected.map(id => row(id, RESULT[results[id].result](results[id])))}</ul>
        <p className="flex justify-between text-[11px] text-slate-500"><span>{fmtDate(dates[0])}</span><span>{fmtDate(dates.at(-1))}</span></p>
      </div>
      {forks.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-400">Fork readings that appeared</h4>
          <ul className="mt-1 space-y-1 text-sm text-slate-300">
            {forks.map(f => <li key={f.title}>{f.title}: {f.seen.map(([label, s]) => `${label} (${days(s.count)}, from ${fmtDate(s.first)})`).join('; ')}</li>)}
          </ul>
        </div>
      )}
      {others.length > 0 && (
        <details>
          <summary className="cursor-pointer py-2 text-xs text-slate-400">Other conditions that were on ({others.length})</summary>
          <ul className="divide-y divide-slate-800">{others.map(id => row(id))}</ul>
        </details>
      )}
    </div>
  )
}

export default function ReplayTab({ registry, today, names, onDate, loadingDate, error }) {
  const list = episodes(registry, today)
  const [id, setId] = useState(list[0].id), [date, setDate] = useState(list[0].acute.date), [result, setResult] = useState({})
  useEffect(() => {
    let live = true
    contagionApi(`?view=episode&id=${id}`).then(view => live && setResult({ id, view }), e => live && setResult({ id, error: e.message }))
    return () => { live = false }
  }, [id])
  const ready = result.id === id ? result : {}
  return (
    <div className="space-y-4">
      <form onSubmit={e => { e.preventDefault(); onDate(date) }} className="flex items-end gap-2">
        <label className="text-[11px] text-slate-400">See the whole section on a past date
          <input required type="date" min={FIRST_DATE} max={today} value={date} onChange={e => setDate(e.target.value)} className={INPUT} />
        </label>
        <button disabled={!!loadingDate} className="rounded bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50">{loadingDate ? 'Loading…' : 'Open'}</button>
      </form>
      {error && <p className="text-sm text-red-400">That date could not be loaded: {error}</p>}
      <Pills label="Episode" value={id} onChange={setId} options={list.map(e => [e.id, e.name])} />
      {ready.error && <p className={`${CARD} p-4 text-sm text-red-400`}>This replay could not be loaded: {ready.error}</p>}
      {!ready.view && !ready.error && <p className={`${CARD} animate-pulse px-4 py-10 text-center text-sm text-slate-500`}>Replaying…</p>}
      {ready.view && <Episode episode={registry.episodes[id]} view={ready.view} registry={registry} names={names} onDate={onDate} />}
      <p className="text-[11px] text-slate-500">Replays use only values that would have been published by each day. Unemployment, core PCE, term premium and the OFR index use today’s revised figures.</p>
    </div>
  )
}
