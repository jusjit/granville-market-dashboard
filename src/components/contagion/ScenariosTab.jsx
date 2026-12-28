import { CircleAlert, CircleDashed, CircleMinus, Eye } from 'lucide-react'
import { conditionLines, eventText, fmtDate, forkReading, isElevated, linkText, nodeState, overlap, scenarioEvents, STAGE, stalledLinks } from '../../lib/contagion'
import { CARD, SUMMARY } from './styles'

const FALSIFIER = {
  met: { Icon: CircleAlert, label: 'Met', cls: 'text-rose-300' },
  not_met: { Icon: CircleMinus, label: 'Not met', cls: 'text-slate-400' },
  manual: { Icon: Eye, label: 'Judge by eye', cls: 'text-slate-400' },
  no_data: { Icon: CircleDashed, label: 'No data', cls: 'text-slate-500' },
}
const LIST = new Intl.ListFormat('en-US')
const STAGE_ORDER = ['sustained', 'building']
const FALSIFIER_ORDER = Object.keys(FALSIFIER)

function Falsifiers({ scenario: s, board }) {
  const list = s.falsifiers
    .map((f, i) => ({ ...f, state: f.when ? board.states.scenario[`${s.id}/falsifier_${i + 1}`]?.state ?? 'no_data' : 'manual' }))
    .sort((a, b) => FALSIFIER_ORDER.indexOf(a.state) - FALSIFIER_ORDER.indexOf(b.state))
  const met = list.filter(f => f.state === 'met').length
  return (
    <div className={`rounded-lg border p-3 ${met ? 'border-rose-900 bg-rose-950/40' : 'border-slate-700 bg-slate-950/40'}`}>
      <h4 className="text-sm font-semibold text-slate-100">Evidence against this scenario: {met} of {list.length} met</h4>
      <ul className="mt-2 space-y-2.5">
        {list.map(f => {
          const { Icon, label, cls } = FALSIFIER[f.state]
          return (
            <li key={f.text} className="flex gap-2 text-sm">
              <Icon size={16} aria-hidden className={`mt-0.5 shrink-0 ${cls}`} />
              <div>
                <span className={f.state === 'met' ? 'text-slate-100' : 'text-slate-400'}><span className={cls}>{label}.</span> {f.text}</span>
                {f.when && <p className="text-[11px] text-slate-500">Test: {conditionLines(f.when, board.registry).join('; and ')}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Shared({ part, names, titles }) {
  if (!part?.shared.length) return null
  const others = [...new Set(part.shared.flatMap(x => x.with))].map(id => titles[id])
  return (
    <p className="mt-2 text-xs text-slate-300">
      {part.own.length ? `Only in this scenario: ${part.own.map(id => names[id]).join(', ')}. ` : 'No evidence of its own. '}
      <span className="text-slate-400">Also counted in {LIST.format(others)}: {part.shared.map(x => names[x.node]).join(', ')}.</span>
    </p>
  )
}

function Trigger({ scenario: s, board }) {
  if (!s.trigger) return null
  const { event } = s.trigger, t = board.states.scenario[`${s.id}/trigger`], met = t?.state === 'met', n = s.trigger.within_weekdays
  const status = event ? (met ? `Started by: ${event.name}, ${fmtDate(event.start)}.` : `Not started. Counts from: ${event.name}, ${fmtDate(event.start)}.`)
    : met ? `Trigger met${t.last === board.asOf ? '' : `, last on ${fmtDate(t.last)}`}.` : t?.state === 'not_met' ? `Not triggered in the last ${n} weekdays.` : 'Trigger: no data.'
  return (
    <details className="mb-2 text-sm">
      <summary className="cursor-pointer text-slate-400"><span className={met ? 'font-semibold text-slate-100' : 'text-slate-300'}>{status}</span> {s.trigger.text}</summary>
      <p className="mt-1 text-[11px] text-slate-500">{event ? s.trigger.rationale : `Test: ${conditionLines(s.trigger.when, board.registry).join('; and ')}. Until it is met, this scenario is not marked building or sustained.`}{s.sustained_after_weekdays ? ` It takes ${s.sustained_after_weekdays} weekdays to count as sustained.` : ''}</p>
    </details>
  )
}

// One line per labelled part, such as "Changed: ...".
function BriefingText({ text }) {
  return text.split('\n').map(line => {
    const at = line.indexOf(': ')
    return <p key={line}><span className="font-semibold text-slate-100">{line.slice(0, at + 1)}</span>{line.slice(at + 1)}</p>
  })
}

function Briefing({ briefings }) {
  const [latest, ...earlier] = briefings ?? []
  if (!latest) return null
  return (
    <section className={`${CARD} p-4 text-sm text-slate-300 lg:col-span-2`}>
      <h3 className="mb-2 text-base font-semibold text-slate-100">Briefing, {fmtDate(latest.as_of)}</h3>
      <div className="max-w-prose space-y-2"><BriefingText text={latest.text} /></div>
      <p className="mt-3 text-[11px] text-slate-500">{latest.model === 'plain' ? 'Written by code from the stored readings' : 'Partly written by AI and checked against the stored readings'}. A new one appears only when a reading changes.</p>
      {earlier.length > 0 && (
        <details className="mt-1">
          <summary className={SUMMARY}>Earlier briefings</summary>
          <div className="mt-2 max-w-prose space-y-4 text-xs text-slate-400">
            {earlier.map(b => <div key={b.id} className="space-y-1"><p className="text-slate-300">{fmtDate(b.as_of)}</p><BriefingText text={b.text} /></div>)}
          </div>
        </details>
      )}
    </section>
  )
}

function OverlapNote({ overlap: o }) {
  if (o.shared.length === 0) return null
  return (
    <p className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300 lg:col-span-2">
      <span className="font-semibold text-slate-100">{o.raised.length} scenarios are building or sustained, but they overlap.</span>{' '}
      Together they rest on {o.conditions} condition{o.conditions === 1 ? '' : 's'}, {o.shared.length === o.conditions ? 'all' : `${o.shared.length} of them`} counted more than once. Do not read them as {o.raised.length} separate warnings.
    </p>
  )
}

function Progress({ scenario: s, board, names, onNode }) {
  const { states } = board, state = states.scenario[s.id]
  const stateOf = id => states.node[id]?.state ?? 'no_data'
  const lit = s.chain.nodes.filter(id => isElevated(stateOf(id)))
  const missing = s.chain.nodes.filter(id => !lit.includes(id) && stateOf(id) !== 'normal')
  return (
    <div>
      <p className="text-sm text-slate-200">
        <span className="font-semibold">{lit.length} of {s.chain.nodes.length} conditions</span> at watch or worse.
        {state && state.state !== 'not_started' ? ` The chain has reached: ${names[state.state]}.` : ' The chain has not started.'}
      </p>
      <div className="mt-1 flex gap-0.5">
        {s.chain.nodes.map(id => {
          const st = nodeState(stateOf(id)), label = `${names[id]}: ${st.label}`
          return (
            <button key={id} type="button" onClick={() => onNode(id, s.id)} title={label} aria-label={`${label}. Open on the map`} className="group flex h-9 flex-1 items-center">
              <span className="h-2.5 w-full rounded-sm group-hover:h-4" style={{ background: st.color, opacity: lit.includes(id) ? 1 : 0.45 }} />
            </button>
          )
        })}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
        {lit.map(id => (
          <li key={id} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: nodeState(stateOf(id)).color }} />
            {names[id]}: {nodeState(stateOf(id)).label.toLowerCase()}{state?.unlinked?.includes(id) ? ' (not linked to the chain)' : ''}
          </li>
        ))}
      </ul>
      {missing.length > 0 && <p className="mt-1 text-[11px] text-slate-500">No data: {missing.map(id => names[id]).join(', ')}</p>}
      {stalledLinks(s, states).map(({ edge, link }) => <p key={edge.from + edge.to} className="mt-2 text-xs text-slate-400">{linkText(link, edge, names)}</p>)}
    </div>
  )
}

function Card({ scenario: s, board, part, onNode, onForks }) {
  const { registry, states } = board
  const stage = states.scenario[`${s.id}/stage`], raised = stage && stage.state !== 'none'
  const titles = Object.fromEntries(Object.values(registry.scenarios).map(x => [x.id, x.title]))
  const names = Object.fromEntries(Object.values(registry.nodes).map(n => [n.id, n.name]))
  const recent = scenarioEvents(board.events, s).slice(0, 5)
  const influences = (title, list) => list?.length > 0 && (
    <div>
      <p className="text-slate-300">{title}</p>
      <ul className="list-disc pl-4">
        {list.map(x => <li key={x.note}>{x.note}{x.node ? ` (${names[x.node]}: ${nodeState(states.node[x.node]?.state).label.toLowerCase()})` : ''}</li>)}
      </ul>
    </div>
  )

  return (
    <article className={`${CARD} space-y-4 p-4`}>
      <header>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-100">{s.title}</h3>
          <span className="rounded border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-400">{s.status === 'active' ? 'Active' : 'Watching'}</span>
        </div>
        <p className="mt-1 text-sm text-slate-400">{s.thesis}</p>
      </header>

      <div>
        <Trigger scenario={s} board={board} />
        {raised && (
          <p className="mb-2 text-sm text-slate-300">
            <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-semibold ${stage.state === 'sustained' ? 'bg-amber-300 text-slate-950' : 'border border-amber-300 text-amber-300'}`}>{STAGE[stage.state].label}</span>
            {s.trigger?.needs ? `At least ${s.trigger.needs} conditions` : 'At least half'} on for {stage.value} weekday{stage.value === 1 ? '' : 's'}, since {fmtDate(stage.since)}.
          </p>
        )}
        <Progress scenario={s} board={board} names={names} onNode={onNode} />
        <Shared part={part} names={names} titles={titles} />
      </div>
      <Falsifiers scenario={s} board={board} />

      {s.forks.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-400">Fork readings</h4>
          <ul className="mt-1 text-sm">
            {s.forks.map(id => {
              const r = forkReading(registry.forks[id], states.fork[id])
              return (
                <li key={id}>
                  <button type="button" onClick={onForks} className="py-1 text-left text-slate-400 hover:text-slate-200">
                    <span className={r.clear ? 'font-semibold text-slate-100' : 'text-slate-300'}>{r.label}</span> · {registry.forks[id].title}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {!board.replay && <div>
        <h4 className="text-xs font-semibold text-slate-400">Latest changes</h4>
        {recent.length === 0
          ? <p className="mt-1 text-sm text-slate-500">None recorded yet.</p>
          : <ul className="mt-1 space-y-1 text-sm text-slate-300">{recent.map(e => <li key={e.id}><span className="text-[11px] text-slate-500">{fmtDate(e.as_of)}</span> {eventText(e, registry)}</li>)}</ul>}
      </div>}

      <details>
        <summary className={SUMMARY}>Past parallels, amplifiers and dampeners</summary>
        <div className="space-y-3 text-xs text-slate-400">
          <div>
            <p className="text-slate-300">Past parallels</p>
            <ul className="list-disc pl-4">
              {s.analogs.map(a => <li key={a.name}><span className="text-slate-300">{a.name}</span> ({fmtDate(a.start)} to {a.end === 'ongoing' ? 'now' : fmtDate(a.end)}): {a.note}</li>)}
            </ul>
          </div>
          {influences('Would make it worse', s.amplifiers)}
          {influences('Would calm it', s.dampeners)}
          {s.my_notes && <div><p className="text-slate-300">Your notes</p><p className="whitespace-pre-line">{s.my_notes}</p></div>}
        </div>
      </details>
    </article>
  )
}

export default function ScenariosTab({ board, onNode, onForks }) {
  // Sustained first, then building, then the rest with active ones on top.
  const order = s => { const i = STAGE_ORDER.indexOf(board.states.scenario[`${s.id}/stage`]?.state); return (i < 0 ? STAGE_ORDER.length : i) * 2 + (s.status !== 'active') }
  const list = Object.values(board.registry.scenarios).filter(s => s.status !== 'archived').sort((a, b) => order(a) - order(b))
  const shared = overlap(board.registry, board.states)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Briefing briefings={board.briefings} />
      <OverlapNote overlap={shared} />
      {list.map(s => <Card key={s.id} scenario={s} board={board} part={shared.byScenario[s.id]} onNode={onNode} onForks={onForks} />)}
    </div>
  )
}
