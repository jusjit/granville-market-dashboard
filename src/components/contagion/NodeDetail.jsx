import { ageDays, fmt, fmtDate, linkState, linkText, nodeState, withUnits } from '../../lib/contagion'
import { LinkMark, StateBadge } from './parts'
import { SUMMARY } from './styles'
import { useLines } from './useLines'

const LEVELS = ['watch', 'stress', 'break']

function Sparkline({ line, watch, units }) {
  if (!line?.values.length) return null
  const { values, dates } = line, W = 240, H = 44
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1
  const x = i => 2 + (i / Math.max(1, values.length - 1)) * (W - 4), y = v => 4 + (1 - (v - lo) / span) * (H - 8)
  return (
    <figure className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-12 w-full" preserveAspectRatio="none" role="img"
        aria-label={`Past year: low ${withUnits(lo, units)}, high ${withUnits(hi, units)}, latest ${withUnits(values.at(-1), units)}`}>
        {watch != null && watch >= lo && watch <= hi && <line x1="0" x2={W} y1={y(watch)} y2={y(watch)} stroke={nodeState('watch').color} strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.7" />}
        <polyline fill="none" stroke="#338ced" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
      </svg>
      <figcaption className="flex justify-between text-[10px] text-slate-500">
        <span>Since {fmtDate(dates[0])}</span><span>{fmt(lo)} to {fmt(hi)}</span>
      </figcaption>
    </figure>
  )
}

function IndicatorRow({ item, board, line, onChart }) {
  const { registry, states, today } = board
  const ind = registry.indicators[item.id], s = states.indicator[item.id]
  const state = s?.sides?.[item.side] ?? s?.state ?? 'no_data'
  const cuts = s?.thresholds?.[item.side], rules = ind.thresholds?.[item.side]
  const sources = ind.inputs.map(i => registry.series[i.series])
  const age = s?.observed ? ageDays(s.observed, today) : null
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => onChart(item.id)} className="text-left text-sm text-slate-200 underline decoration-slate-700 underline-offset-4 hover:decoration-slate-400">{ind.name}</button>
        <StateBadge state={state} />
      </div>
      <p className="mt-1 text-sm">
        <span className="font-semibold text-slate-100">{withUnits(s?.value, ind.units)}</span>
        <span className="text-[11px] text-slate-500">{age === null ? ' No reading stored' : ` ${fmtDate(s.observed)} (${age}d old)`}</span>
      </p>
      {cuts && cuts.watch != null && (
        <p className="text-[11px] text-slate-400">
          {item.side === 'high' ? 'At or above: ' : 'At or below: '}
          {LEVELS.map(l => `${l} ${withUnits(cuts[l], ind.units)}`).join(' · ')}
        </p>
      )}
      <Sparkline line={line} watch={cuts?.watch} units={ind.units} />
      {item.note && <p className="mt-1 text-[11px] text-slate-400">{item.note}</p>}
      <details>
        <summary className={SUMMARY}>Why these levels, and data notes</summary>
        <ul className="space-y-1 pb-1 text-[11px] text-slate-400">
          {rules && LEVELS.map(l => <li key={l}><span className="text-slate-300">{nodeState(l).label}:</span> {rules[l].rationale}{rules[l].episode ? ` (${rules[l].episode})` : ''}</li>)}
          {ind.quality_notes && <li>{ind.quality_notes}</li>}
          {sources.map(x => (
            <li key={x.id}>
              <span className="text-slate-300">{x.name}</span>: {x.source}, {x.frequency}.{x.confidence === 'low' && ' Low confidence.'} {x.quality_notes} {x.license_note}
            </li>
          ))}
        </ul>
      </details>
    </li>
  )
}

export default function NodeDetail({ id, board, scenarioId, onSelect, onChart }) {
  const { registry, states } = board
  const node = registry.nodes[id], s = states.node[id]
  const from = new Date(Date.parse(board.today) - 365 * 86400000).toISOString().slice(0, 10)
  const { lines, error } = useLines(node.indicators.map(i => i.id), { from, to: board.today })
  const names = Object.fromEntries(Object.values(registry.nodes).map(n => [n.id, n.name]))
  const links = Object.values(registry.scenarios)
    .filter(x => x.status !== 'archived' && (scenarioId === 'all' || x.id === scenarioId))
    .flatMap(x => x.chain.edges.filter(e => e.from === id || e.to === id).map(edge => ({ edge, title: x.title, key: `${x.id}/${edge.from}>${edge.to}` })))
  const group = role => node.indicators.filter(i => i.role === role)
  const keys = group('key'), supporting = group('supporting')
  const rule = node.rule.type === 'at_least'
    ? `The state is the highest level that at least ${node.rule.count} of its ${keys.length} key indicators have reached.`
    : keys.length > 1 ? 'The state is that of its most stressed key indicator.' : 'One key indicator sets the state.'
  const row = i => <IndicatorRow key={i.id + i.side} item={i} board={board} line={lines?.[i.id]} onChart={onChart} />

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-base font-semibold text-slate-100">{node.name}</h3>
        <StateBadge state={s?.state} />
      </div>
      {s?.since && <p className="text-[11px] text-slate-400">At watch or worse since {fmtDate(s.since)}</p>}
      <p className="mt-2 text-sm text-slate-300">{node.description}</p>
      {s?.missing?.length > 0 && <p className="mt-2 text-xs text-slate-400">No usable reading: {s.missing.map(i => registry.indicators[i].name).join('; ')}</p>}

      <h4 className="mt-4 text-xs font-semibold text-slate-400">Key indicators</h4>
      <p className="text-[11px] text-slate-500">{rule}</p>
      {error && <p className="mt-1 text-xs text-red-400">Charts could not be loaded: {error}</p>}
      <ul className="divide-y divide-slate-800">{keys.map(row)}</ul>
      {supporting.length > 0 && (
        <>
          <h4 className="mt-3 text-xs font-semibold text-slate-400">Supporting indicators</h4>
          <p className="text-[11px] text-slate-500">Context only. They never change the state.</p>
          <ul className="divide-y divide-slate-800">{supporting.map(row)}</ul>
        </>
      )}

      <h4 className="mt-3 text-xs font-semibold text-slate-400">Links</h4>
      <ul className="mt-1 space-y-3">
        {links.map(({ edge, key, title }) => {
          const link = states.edge[key], other = edge.from === id ? edge.to : edge.from
          return (
            <li key={key} className="text-xs text-slate-400">
              <button type="button" onClick={() => onSelect(other)} className="flex items-center gap-2 py-1 text-left text-sm text-slate-200 hover:text-white">
                <LinkMark state={link?.state} />{edge.from === id ? 'Leads to' : 'Comes from'} {names[other]}
              </button>
              <p><span className="text-slate-300">{linkState(link?.state).label}.</span> {linkText(link, edge, names)}</p>
              <p className="text-slate-500">{edge.mechanism}{scenarioId === 'all' ? ` (${title})` : ''}</p>
            </li>
          )
        })}
      </ul>
      {node.quality_notes && <p className="mt-4 text-[11px] text-slate-500">{node.quality_notes}</p>}
    </div>
  )
}
