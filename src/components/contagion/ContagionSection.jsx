import { useCallback, useEffect, useState } from 'react'
import { ageDays, contagionApi, fmtDate } from '../../lib/contagion'
import ChartsTab from './ChartsTab'
import DataTab from './DataTab'
import ForksTab from './ForksTab'
import MapTab from './MapTab'
import ReplayTab from './ReplayTab'
import ScenariosTab from './ScenariosTab'
import { Pills } from './parts'
import { CARD } from './styles'

const TABS = [['scenarios', 'Scenarios'], ['map', 'Map'], ['forks', 'Forks'], ['charts', 'Charts'], ['replay', 'Replay'], ['data', 'Data']]

export default function ContagionSection() {
  const [live, setLive] = useState(null), [error, setError] = useState(null)
  const [past, setPast] = useState(null), [replaying, setReplaying] = useState(null), [replayError, setReplayError] = useState(null)
  const board = past ?? live
  const [tab, setTab] = useState('scenarios')
  const [scenarioId, setScenarioId] = useState('all'), [node, setNode] = useState(null), [chartId, setChartId] = useState('brent_level')
  const load = useCallback(() => contagionApi('?view=board').then(b => { setLive(b); setError(null) }, e => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  // Shows the whole section as it would have looked on a past date.
  async function openDate(date) {
    setReplaying(date)
    setReplayError(null)
    try {
      setPast(await contagionApi(`?view=board&as_of=${date}`))
      setNode(null)
      setTab('scenarios')
    } catch (e) { setReplayError(e.message) }
    setReplaying(null)
  }
  const backToToday = () => { setPast(null); setNode(null) }

  const openNode = useCallback((id, scenario) => { setScenarioId(scenario); setNode(id); setTab('map') }, [])
  const openChart = useCallback(id => { setChartId(id); setTab('charts') }, [])
  const pickScenario = useCallback(id => { setScenarioId(id); setNode(null) }, [])
  const age = board?.asOf ? ageDays(board.asOf, board.today) : 0, old = age > 3
  const ready = board?.asOf && tab !== 'data'

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500">Contagion Scenarios</h2>
        <span className="text-[11px] text-slate-500">Describes conditions. Not a forecast or trade signal.</span>
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Pills label="View" options={TABS} value={tab} onChange={setTab} />
          {!past && board?.asOf && <span className={`text-xs ${old ? 'text-amber-300' : 'text-slate-500'}`}>{old ? `Last updated ${age} days ago, ` : 'As of '}{fmtDate(board.asOf)}</span>}
        </div>
        {past && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-700 bg-indigo-950 px-4 py-2.5 text-sm text-indigo-100">
            <span><span className="font-semibold">Replay: {fmtDate(past.asOf)}.</span> Uses only values published by then.</span>
            <button type="button" onClick={backToToday} className="rounded bg-indigo-600 px-3 py-1.5 text-xs text-white">Back to today</button>
          </div>
        )}
        {tab === 'data' && <DataTab />}
        {tab !== 'data' && error && <p className={`${CARD} p-4 text-sm text-red-400`}>The scenarios could not be loaded: {error} <button type="button" onClick={load} className="ml-2 underline">Try again</button></p>}
        {tab !== 'data' && !board && !error && <p className={`${CARD} animate-pulse px-4 py-10 text-center text-sm text-slate-500`}>Loading scenarios…</p>}
        {tab !== 'data' && board && !board.asOf && <p className={`${CARD} p-4 text-sm text-slate-400`}>No states are stored yet. They appear after the first data update.</p>}
        {ready && tab === 'scenarios' && <ScenariosTab board={board} onNode={openNode} onForks={() => setTab('forks')} />}
        {ready && tab === 'map' && <MapTab board={board} scenarioId={scenarioId} onScenario={pickScenario} selected={node} onSelect={setNode} onChart={openChart} />}
        {ready && tab === 'forks' && <ForksTab board={board} onChart={openChart} />}
        {ready && tab === 'replay' && <ReplayTab registry={live?.registry ?? board.registry} today={live?.today ?? board.today} names={board.registry.nodes} onDate={openDate} loadingDate={replaying} error={replayError} />}
        {ready && tab === 'charts' && <ChartsTab board={board} chartId={chartId} onChart={setChartId} onReload={past ? () => { load(); openDate(past.asOf).then(() => setTab('charts')) } : load} />}
      </div>
    </section>
  )
}
