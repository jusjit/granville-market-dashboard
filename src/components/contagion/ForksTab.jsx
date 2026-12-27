import { ageDays, conditionLines, fmtDate, forkReading, withUnits } from '../../lib/contagion'
import { CARD, SUMMARY } from './styles'

function Fork({ fork, board, onChart }) {
  const { registry, states, today } = board
  const state = states.fork[fork.id], reading = forkReading(fork, state)
  return (
    <div className={`${CARD} p-4`}>
      <p className="text-xs text-slate-400">{fork.title}</p>
      <p className="mt-1 text-sm text-slate-300">{fork.question}</p>
      <p className={`mt-2 text-lg font-semibold ${reading.clear ? 'text-white' : 'text-slate-400'}`}>{reading.label}</p>
      <p className="text-sm text-slate-400">{reading.meaning}</p>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {fork.shows.map(id => {
            const v = state?.values?.[id], ind = registry.indicators[id]
            return (
              <tr key={id} className="border-t border-slate-800">
                <td className="py-1.5 pr-2">
                  <button type="button" onClick={() => onChart(id)} className="text-left text-slate-300 underline decoration-slate-700 underline-offset-4 hover:decoration-slate-400">{ind.name}</button>
                  {v?.date && ageDays(v.date, today) > 5 && <span className="block text-[11px] text-slate-500">as of {fmtDate(v.date)}{v.status === 'stale' ? ', stale' : ''}</span>}
                </td>
                <td className="whitespace-nowrap py-1.5 text-right align-top tabular-nums text-slate-100">{withUnits(v?.value, ind.units)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <details className="mt-1">
        <summary className={SUMMARY}>What each reading needs</summary>
        <div className="space-y-2 text-[11px] text-slate-400">
          {fork.branches.map(b => (
            <div key={b.id}>
              <p className="text-slate-300">{b.label}</p>
              <ul className="list-disc pl-4">{conditionLines(b.when, registry).map(l => <li key={l}>{l}</li>)}</ul>
            </div>
          ))}
          <p>{fork.rationale}</p>
        </div>
      </details>
    </div>
  )
}

export default function ForksTab({ board, onChart }) {
  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      {Object.values(board.registry.forks).map(f => <Fork key={f.id} fork={f} board={board} onChart={onChart} />)}
    </div>
  )
}
