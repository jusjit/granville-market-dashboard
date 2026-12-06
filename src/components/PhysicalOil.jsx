const card = 'rounded-lg border border-slate-800 bg-slate-900/30 px-3 py-2'
const tile = 'rounded-lg border border-slate-800 bg-slate-950/40 px-2.5 py-1.5'
const heading = 'text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5'
const label = 'text-[9px] text-slate-500 uppercase tracking-wider'
const value = 'text-sm font-semibold tabular-nums text-slate-300'
const note = 'text-[9px] text-slate-600'

const signed = (n, d = 2) => n == null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(d)}`

export function PhysicalOil({ physical }) {
  const { spread, eia, flows = [] } = physical ?? {}
  if (!spread && !eia && !flows.length) return null
  return (
    <div className={card}>
      <p className={heading}>
        Physical Oil <span className="normal-case font-normal text-slate-600">(independent — not used in geo scoring)</span>
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {spread ? (
          <div className={tile}>
            <p className={label}>Brent spot − futures</p>
            <p className={value}>{signed(spread.spread)} $/bbl</p>
            <p className={note}>{spread.spot.toFixed(2)} vs {spread.futures.toFixed(2)} · {spread.date}</p>
            <p className={note}>{spread.sessions}-session avg {signed(spread.avg20)}</p>
          </div>
        ) : (
          <div className={tile}><p className={label}>Brent spot − futures</p><p className={note}>Unavailable</p></div>
        )}
        {flows.map(f => (
          <div key={f.id} className={tile}>
            <p className={label}>{f.name}</p>
            <p className={value}>{Math.round(f.flowRatio * 100)}% of normal</p>
            <p className={note}>{f.currentMbd} of {f.baselineMbd} mb/d · {f.date}</p>
            {f.transits7d != null && (
              <p className={note}>{f.transits7d} transits/day (7d) vs {f.transitsBaseline}</p>
            )}
          </div>
        ))}
      </div>

      {eia && (
        <>
          <p className={`${label} mt-2 mb-1`}>US inventories · week ending {eia.weekEnding} (EIA)</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {eia.stocks.map(s => (
              <div key={s.label} className={tile}>
                <p className={label}>{s.label}</p>
                <p className={value}>{s.value?.toFixed(1)}M</p>
                <p className={note}>wk {signed(s.weekChange, 1)}M · yr {signed(s.yearPct, 1)}%</p>
              </div>
            ))}
            {eia.utilization && (
              <div className={tile}>
                <p className={label}>Refinery runs</p>
                <p className={value}>{eia.utilization.value}%</p>
                <p className={note}>prior {eia.utilization.prior}% · yr ago {eia.utilization.yearAgo}%</p>
              </div>
            )}
          </div>
        </>
      )}

      <p className={`${note} mt-1.5`}>
        Positive spread = barrels available now cost more than the front-month contract; small gaps can be timing noise.
        Transit estimates come from ship tracking, so tankers running with transponders off are not counted.
      </p>
    </div>
  )
}

const STANCE = {
  escalation: 'text-red-300 border-red-900/50',
  'de-escalation': 'text-emerald-300 border-emerald-900/50',
  neutral: 'text-slate-400 border-slate-700/50',
}

function Row({ kind, oil, children }) {
  return (
    <li className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-300">
      <span className={`shrink-0 px-1 rounded border text-[8px] uppercase mt-0.5 ${STANCE[kind] ?? STANCE.neutral}`}>{kind}</span>
      <span>{children}{oil && <span className="ml-1 text-[8px] uppercase text-amber-500/80">oil</span>}</span>
    </li>
  )
}

export function AnalystCard({ ruins }) {
  if (!ruins) return null
  const { analystCalls = [], missedStories = [] } = ruins
  return (
    <div className={card}>
      <p className={heading}>
        Analyst Views <span className="normal-case font-normal text-slate-600">(Ruins Report — opinion, not used in geo scoring)</span>
      </p>
      <a href={ruins.link} target="_blank" rel="noopener noreferrer" className="text-[11px] text-indigo-300 hover:text-indigo-200">
        {ruins.title}
      </a>
      <p className={note}>Published {new Date(ruins.publishedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>

      <p className={`${label} mt-2 mb-1`}>Possibly missed by our headlines</p>
      {missedStories.length ? (
        <ul className="space-y-1">
          {missedStories.map((m, i) => (
            <Row key={i} kind={m.type} oil={m.oil_relevant}>
              {m.story}
              {m.followUpHits != null && (
                <span className="ml-1 text-[9px] text-slate-500">
                  · {m.followUpHits > 0 ? `targeted search found ${m.followUpHits}` : 'not found even by targeted search'}
                </span>
              )}
            </Row>
          ))}
        </ul>
      ) : <p className={note}>No uncovered stories found.</p>}

      <p className={`${label} mt-2 mb-1`}>Analyst calls (not yet graded)</p>
      <ul className="space-y-1">
        {analystCalls.map((c, i) => (
          <Row key={i} kind={c.stance} oil={c.oil_relevant}>
            <span className="font-semibold">{c.analyst}:</span> {c.call}
            {c.timeframe && <span className="text-slate-500"> ({c.timeframe})</span>}
          </Row>
        ))}
      </ul>
      <p className={`${note} mt-1.5`}>AI-extracted from an AI-assisted digest — open the source before relying on a claim.</p>
    </div>
  )
}
