import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { isElevated, LINK_STATE, linkState, mapGraph, nodeState, readableLayout } from '../../lib/contagion'
import NodeDetail from './NodeDetail'
import { LinkMark, Pills, StateBadge } from './parts'
import { CARD } from './styles'

const DRAW_ORDER = Object.keys(LINK_STATE).reverse() // bright links last, so faint ones never cover them

function useWidth() {
  const ref = useRef(null), [width, setWidth] = useState(0)
  useEffect(() => {
    const watcher = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)))
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])
  return [ref, width]
}

function MapNode({ node, layout, name, state, selected, onSelect }) {
  const s = nodeState(state), hot = isElevated(state)
  return (
    <button type="button" aria-pressed={selected} onClick={() => onSelect(selected ? null : node.id)}
      className={`absolute flex flex-col items-center justify-center rounded-lg border bg-slate-950 px-1 text-center leading-tight ${selected ? 'ring-2 ring-indigo-400' : ''} ${state === 'no_data' ? 'border-dashed' : ''}`}
      style={{
        left: node.x - layout.nodeWidth / 2, top: node.y - layout.nodeHeight / 2, width: layout.nodeWidth, height: layout.nodeHeight,
        borderColor: s.color, borderWidth: hot ? 2 : 1, background: hot ? `color-mix(in srgb, ${s.color} 16%, #020617)` : undefined,
      }}>
      <span className={`text-[11px] ${hot ? 'font-semibold text-white' : 'text-slate-300'}`}>{name}</span>
      <span className="text-[10px]" style={{ color: hot ? s.color : '#94a3b8' }}>{s.label}</span>
    </button>
  )
}

export default function MapTab({ board, scenarioId, onScenario, selected, onSelect, onChart }) {
  const { registry, states } = board
  const [ref, width] = useWidth()
  const layout = useMemo(() => (width ? readableLayout(mapGraph(registry, scenarioId), width) : null), [registry, scenarioId, width])
  const scenarios = Object.values(registry.scenarios).filter(s => s.status !== 'archived')

  useEffect(() => {
    if (!selected) return
    const close = e => e.key === 'Escape' && onSelect(null)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [selected, onSelect])

  const edges = (layout?.edges ?? [])
    .map(e => ({ ...e, state: states.edge[e.key]?.state ?? 'no_data' }))
    .sort((a, b) => DRAW_ORDER.indexOf(a.state) - DRAW_ORDER.indexOf(b.state))

  return (
    <div className="space-y-3">
      <Pills label="Scenario" value={scenarioId} onChange={onScenario} options={[['all', 'All scenarios'], ...scenarios.map(s => [s.id, s.title])]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className={`${CARD} p-3`}>
          <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
            {['normal', 'watch', 'stress', 'break', 'no_data'].map(s => <StateBadge key={s} state={s} />)}
            {['active', 'confirmed', 'waiting', 'overdue', 'inactive'].map(s => <span key={s} className="inline-flex items-center gap-1.5"><LinkMark state={s} />{linkState(s).label}</span>)}
          </div>
          {layout?.width > width && <p className="mb-2 text-[11px] text-slate-400">Scroll sideways to see the whole map, or pick one scenario above.</p>}
          <div ref={ref} className="overflow-x-auto">
          <div className="relative" style={{ width: layout?.width, height: layout ? layout.height : 400 }}>
            {layout && (
              <svg aria-hidden width={layout.width} height={layout.height} className="absolute inset-0">
                <defs>
                  {Object.entries(LINK_STATE).map(([id, s]) => (
                    <marker key={id} id={`contagion-arrow-${id}`} viewBox="0 0 8 8" refX="4" refY="4" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                      <path d="M0,0 L8,4 L0,8 z" fill={s.color} />
                    </marker>
                  ))}
                </defs>
                {edges.map(e => {
                  const s = linkState(e.state), arrow = `url(#contagion-arrow-${e.state})`
                  const dim = selected && e.from !== selected && e.to !== selected
                  return (
                    <path key={e.key} d={e.d} fill="none" stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} opacity={dim ? 0.35 : 1}
                      markerEnd={e.reversed ? undefined : arrow} markerStart={e.reversed ? arrow : undefined} />
                  )
                })}
              </svg>
            )}
            {layout?.nodes.map(n => (
              <MapNode key={n.id} node={n} layout={layout} name={registry.nodes[n.id].name} state={states.node[n.id]?.state ?? 'no_data'} selected={selected === n.id} onSelect={onSelect} />
            ))}
          </div>
          </div>
        </div>
        {/* A side column on wide screens, a sheet over the bottom of the screen on phones. */}
        {selected ? (
          <aside aria-label="Condition details" className={`${CARD} fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-b-none p-4 shadow-2xl lg:sticky lg:top-4 lg:z-auto lg:max-h-[calc(100vh-2rem)] lg:self-start lg:rounded-b-xl lg:shadow-none`}>
            <button type="button" onClick={() => onSelect(null)} aria-label="Close" className="sticky top-0 float-right ml-2 rounded-full bg-slate-800 p-2.5 text-slate-300"><X size={16} /></button>
            <NodeDetail key={selected} id={selected} board={board} scenarioId={scenarioId} onSelect={onSelect} onChart={onChart} />
          </aside>
        ) : <p className="text-sm text-slate-500">Select a condition to see its indicators, levels and links.</p>}
      </div>
    </div>
  )
}
