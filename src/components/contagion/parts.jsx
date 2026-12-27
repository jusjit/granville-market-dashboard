import { linkState, nodeState } from '../../lib/contagion'
import { CARD_PILL_OFF, CARD_PILL_ON } from './styles'

export function StateBadge({ state }) {
  const s = nodeState(state)
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-200">
      <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}
    </span>
  )
}

export function LinkMark({ state }) {
  const s = linkState(state)
  return (
    <svg aria-hidden width="26" height="8" className="inline-block shrink-0 align-middle">
      <line x1="1" y1="4" x2="25" y2="4" stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} strokeLinecap="round" />
    </svg>
  )
}

export function Pills({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={`rounded-full border px-3 py-1.5 text-xs ${value === id ? CARD_PILL_ON : CARD_PILL_OFF}`}>
          {text}
        </button>
      ))}
    </div>
  )
}
