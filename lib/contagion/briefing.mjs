// Daily briefing. Code picks the facts and writes the bottom line and the caution. A language model words what
// changed and what did not, and its draft is checked against the facts before it is stored with them. Written only when a reading has changed.
import { eventText, fmtDate, forkReading, isElevated, nodeState, overlap, STAGE, withUnits } from '../../src/lib/contagion.js'

export const MODEL = 'gemini-3-flash-preview'
export const PLAIN = 'plain' // stored as the model when the text was written by code
export const MAX_WORDS = 150
const MAX_CHANGES = 7, MAX_AGAINST = 2

const LIST = new Intl.ListFormat('en-US')
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// One entry per item since the last briefing. A move that was undone in between is not a change.
export function netEvents(events) {
  const byItem = new Map()
  for (const e of [...events].sort((a, b) => a.id - b.id)) {
    const key = `${e.kind}|${e.subject_id}`, first = byItem.get(key)
    byItem.set(key, first ? { ...e, from_state: first.from_state, rerun: first.rerun && !!e.detail?.rerun } : { ...e, rerun: !!e.detail?.rerun })
  }
  return [...byItem.values()].filter(e => e.from_state !== e.to_state)
}

const isPart = (e, part) => e.kind === 'scenario' && e.subject_id.includes(`/${part}`)
const reported = e => e.kind === 'node' || e.kind === 'fork' || ['stage', 'trigger', 'falsifier_'].some(p => isPart(e, p))
const QUIET = new Set(['normal', 'none', 'not_met', 'no_data'])
// A source dropping out or coming back is only news if it hides or reveals something that was on.
const isNews = e => reported(e) && !e.rerun && !((e.from_state === 'no_data' || e.to_state === 'no_data') && QUIET.has(e.from_state) && QUIET.has(e.to_state))

// Everything the briefing may say, as short lines. states has the shape of the board view.
export function briefingFacts({ registry, states, events, asOf, previous }) {
  const scenarios = Object.values(registry.scenarios).filter(s => s.status !== 'archived')
  const net = netEvents(events).filter(reported)
  const reading = id => { const s = states.indicator[id], i = registry.indicators[id]; return `${i.name} ${withUnits(s?.value, i.units)} on ${fmtDate(s?.observed)}` }
  const condition = id => {
    const n = registry.nodes[id], s = states.node[id], used = scenarios.filter(x => x.chain.nodes.includes(id)).length
    const ids = isElevated(s?.state) ? s.drivers : n.indicators.filter(i => i.role === 'key').map(i => i.id).filter(i => states.indicator[i]?.value != null)
    return `${ids.map(reading).join('; ')}${used > 1 ? `. Counted in ${used} scenarios` : ''}`
  }
  const line = e => {
    if (e.kind === 'node') return `${registry.nodes[e.subject_id].name}: now ${nodeState(e.to_state).label}, was ${nodeState(e.from_state).label}. Reading: ${condition(e.subject_id)}`
    if (e.kind === 'fork') return `${eventText(e, registry)}. ${forkReading(registry.forks[e.subject_id], states.fork[e.subject_id]).meaning}`
    return `${registry.scenarios[e.subject_id.split('/')[0]]?.title}: ${eventText(e, registry)}`
  }
  // Stage changes first, then conditions by how stressed they are or were, then the rest.
  const rank = e => (isPart(e, 'stage') ? 9 : e.kind === 'node' ? 2 * Math.max(...[e.to_state, e.from_state].map(x => ['watch', 'stress', 'break'].indexOf(x) + 1)) + isElevated(e.to_state) : 0)
  const news = net.filter(isNews).sort((a, b) => rank(b) - rank(a)), changedNodes = new Set(news.filter(e => e.kind === 'node').map(e => e.subject_id))
  const lit = Object.keys(registry.nodes).filter(id => isElevated(states.node[id]?.state))
  const stage = s => states.scenario[`${s.id}/stage`]
  const shared = overlap(registry, states)
  const raised = state => scenarios.filter(s => stage(s)?.state === state).map(s => {
    const on = s.chain.nodes.filter(n => lit.includes(n)), own = shared.byScenario[s.id]?.own.length ?? 0
    return `${s.title}: ${on.length} of ${s.chain.nodes.length} conditions on, for ${count(stage(s).value, 'weekday')} since ${fmtDate(stage(s).since)}${own < on.length ? `. ${own} of these ${own === 1 ? 'is' : 'are'} its own; the rest also count in another raised scenario` : ''}`
  })
  const litIn = s => (shared.raised.includes(s.id) ? 100 : 0) + s.chain.nodes.filter(n => lit.includes(n)).length
  const against = scenarios.filter(litIn).sort((a, b) => litIn(b) - litIn(a)).flatMap(s => s.falsifiers.flatMap((f, i) => (states.scenario[`${s.id}/falsifier_${i + 1}`]?.state === 'met' ? [`Against "${s.title.split(' (')[0]}": ${f.text}`] : [])))
  const unclear = Object.values(registry.forks).filter(f => states.fork[f.id]?.state === 'unclear').map(f => `${f.title}: more than one test is met`)
  const missing = scenarios.flatMap(s => s.chain.nodes).filter((id, i, all) => all.indexOf(id) === i && states.node[id]?.state === 'no_data').map(id => registry.nodes[id].name)
  const facts = {
    asOf, previous: previous ?? null, bottomLine: bottomLine(),
    changed: news.slice(0, MAX_CHANGES).map(line), moreChanges: Math.max(0, news.length - MAX_CHANGES),
    recalculated: net.filter(e => e.rerun).map(e => eventText(e, registry)),
    unchanged: lit.filter(id => !changedNodes.has(id)).map(id => `${registry.nodes[id].name}: ${nodeState(states.node[id].state).label}${states.node[id].since ? ` since ${fmtDate(states.node[id].since)}` : ''}. ${condition(id)}`),
    sustained: raised('sustained'), building: raised('building'),
    mixed: [...against, ...unclear].slice(0, MAX_AGAINST),
    forks: Object.values(registry.forks).map(f => [f, forkReading(f, states.fork[f.id])]).filter(([, r]) => r.clear).map(([f, r]) => `${f.title}: ${r.label}`),
    missing,
    changedNames: news.flatMap(e => (e.kind === 'node' ? [registry.nodes[e.subject_id].name] : e.kind === 'fork' ? [registry.forks[e.subject_id].title] : [registry.scenarios[e.subject_id.split('/')[0]].title.split(' (')[0]])),
    forkNames: Object.values(registry.forks).map(f => f.title),
    // The current state of everything the draft could name, for checking what it claims.
    states: Object.fromEntries([
      ...Object.values(registry.nodes).map(n => [n.name, nodeState(states.node[n.id]?.state).label]),
      ...scenarios.map(s => [s.title.split(' (')[0], STAGE[stage(s)?.state]?.label ?? 'No data']),
    ]),
  }
  return { ...facts, caution: cautionLine(facts) }
  function bottomLine() {
    const of = state => scenarios.filter(s => stage(s)?.state === state).map(s => s.title), [top, early] = [of('sustained'), of('building')]
    const on = `${count(lit.length, 'condition')} at watch or worse.`
    if (!top.length && !early.length) return `No scenario is building or sustained, with ${on}`
    const parts = [top.length ? `Sustained: ${LIST.format(top)}.` : 'No scenario is sustained.', ...(early.length ? [`Building: ${LIST.format(early)}.`] : [])]
    if (shared.shared.length) parts.push(`They share ${count(shared.shared.length, 'condition')}, so they are not separate warnings.`)
    return parts.join(' ')
  }
}

function cautionLine({ mixed, missing }) {
  const gaps = missing.length ? `No data on ${LIST.format([...missing.slice(0, 3), ...(missing.length > 3 ? [`${missing.length - 3} more`] : [])])}.` : ''
  const evidence = mixed.map(m => m.replace(/\.?$/, '.'))
  const fits = evidence.length > 1 && words([...evidence, gaps].join(' ')) > 50 ? evidence.slice(0, 1) : evidence
  return [...fits, gaps].filter(Boolean).join(' ')
}

const block = (title, lines) => `${title}:\n${lines.length ? lines.map(l => `- ${l}`).join('\n') : '- none'}`
export const factsText = f => [
  `As of ${fmtDate(f.asOf)}. ${f.previous ? `Last briefing: ${fmtDate(f.previous)}.` : 'This is the first briefing, so there is nothing to compare with.'}`,
  `BOTTOM LINE (already written): ${f.bottomLine}`,
  block('CHANGED since the last briefing, most important first', [...f.changed, ...(f.moreChanges ? [`${f.moreChanges} smaller changes are not listed`] : [])]),
  block('CHANGED ONLY BECAUSE THE RULES OR INPUTS WERE EDITED, not the market', f.recalculated),
  block('UNCHANGED and at watch or worse', f.unchanged),
  block('SUSTAINED scenarios', f.sustained), block('BUILDING scenarios', f.building), block('CLEAR FORK READINGS', f.forks),
  `CAUTION (already written): ${f.caution || 'none'}`,
].join('\n\n')

export function buildPrompt(f, fault) {
  return `You write a short daily briefing for a private dashboard that tracks how market stress could spread. The reader is not a specialist. Use only the facts below.

${factsText(f)}

The bottom line and the caution are already written. Write only the two lines between them, in plain English, at most ${MAX_WORDS - 15 - words(`${f.bottomLine} ${f.caution}`)} words in total, in exactly this form:
Changed: ${f.changed.length ? 'the two to four changes that matter most' : f.previous ? 'say nothing changed' : 'say this is the first briefing'}.
Unchanged: what is still at watch or worse, or that nothing is.

Rules:
- Do not repeat the bottom line or the caution.
- Name each condition and scenario exactly as written in the facts, and only under the heading it belongs to.
- Give each condition's current state exactly: Watch, Stress, Break or Normal. Never put two states in one sentence; group conditions only if they share the same state. If one eased, say so.
- Dates belong to readings, not to the change of state. Write "Credit spreads moved to Stress, with the reading at 0.5 as of Apr 4", never "moved to Stress on Apr 4".
- Mention each condition once, even if several scenarios count it.
- Copy numbers, units and dates exactly as given. Do not round, add up, or work out new ones.
- Say what the readings are. Do not say why they moved, unless a fact above says so.
- No forecasts, probabilities, scores, or advice about trades or positions.
- If something changed only because the rules or inputs were edited, say so or leave it out.
- No markdown, no lists.${fault ? `\n\nYour last draft was rejected: ${fault}. Fix that.` : ''}`
}

const words = text => text.trim().split(/\s+/).length
const numbers = text => (text.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
const BANNED = /\b(probabilit\w*|probabl\w*|likel\w+|unlikely|odds|chances?|bullish|bearish|forecasts?|predict\w*|recommend\w*|should|buy|sell|hedge|overweight|underweight|crash\w*)\b/gi

// The problem with a draft, or null. Numbers and loaded words are allowed only if the facts contain them.
export function draftFault(text, facts) {
  const source = factsText(facts)
  for (const part of ['Bottom line:', 'Changed:', 'Unchanged:']) if (text.split(part).length !== 2) return `it needs exactly one "${part}" line`
  if (words(text) > MAX_WORDS) return `it has ${words(text)} words and the limit is ${MAX_WORDS}`
  const known = new Set(numbers(source)), extra = numbers(text).find(n => !known.has(n))
  if (extra !== undefined) return `the number ${extra} is not in the facts`
  const minus = /[-\u2212]\s?\$?/.source, signed = (n, t, sign) => new RegExp(`(^|[^\\d.])${sign}${String(n).replace('.', '\\.')}(?![\\d]|\\.\\d)`).test(t)
  for (const [, up, down, n] of text.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/\b(?:(up|rose|rising|gained|gaining)|(down|fell|falling|lost|losing))\s+(?:by\s+)?\$?(\d+(?:\.\d+)?)/gi)) {
    if (up && signed(n, source, minus)) return `the reading ${n} is negative, not a rise`
    if (down && !signed(n, source, minus)) return `the reading ${n} is not negative, so it is not a fall`
  }
  const word = (text.match(BANNED) ?? []).find(w => !new RegExp(`\\b${w}\\b`, 'i').test(source))
  if (word) return `the word "${word}" is not allowed`
  if (/\b(?:watch|stress|break|normal|building|sustained)\b,? (?:on|by) [A-Z][a-z]{2} \d/i.test(text)) return 'it gives a reading date as the date a state changed'
  const [changed, unchanged] = text.slice(text.indexOf('Changed:')).split('\nCaution:')[0].split('Unchanged:')
  return stateFault(changed, facts, true) ?? stateFault(unchanged, facts, false)
}

const STATE_WORD = /\b(Normal|Watch|Stress|Break|Building|Sustained|Below half)\b/g
// Any sentence that names conditions or scenarios and a state must give the current state of each.
function stateFault(text, { states, changedNames, forkNames }, inChanged) {
  const names = [...Object.keys(states), ...forkNames].sort((a, b) => b.length - a.length)
  for (const sentence of text.split(/(?<=[.;])\s+|\n+/)) {
    let rest = sentence
    const named = names.filter(n => { const at = rest.toLowerCase().indexOf(n.toLowerCase()); if (at < 0) return false; rest = rest.slice(0, at) + '#'.repeat(n.length) + rest.slice(at + n.length); return true })
    const misplaced = named.find(n => changedNames.includes(n) !== inChanged)
    if (misplaced) return `"${misplaced}" ${inChanged ? 'did not change' : 'changed, so it does not belong under Unchanged'}`
    const found = named.filter(n => states[n]), said = [...rest.replace(/\b(?:from|was|were) (?:Normal|Watch|Stress|Break|Building|Sustained|Below half)\b/gi, '').matchAll(new RegExp(STATE_WORD, 'gi'))].map(m => m[1].toLowerCase())
    if (said.length && !found.length && !/\b(no|nothing|none)\b/i.test(sentence)) return `use the exact names of the conditions in this sentence: "${sentence.slice(0, 120)}"`
    if (found.length > 1 && new Set(said).size > 1) return `give only one state per sentence, so each condition's state is clear: "${sentence.slice(0, 120)}"`
    const wrong = said.length && (found.find(n => !said.includes(states[n].toLowerCase())) ?? (found.length && said.find(w => !found.some(n => states[n].toLowerCase() === w))))
    if (wrong) return states[wrong] ? `"${wrong}" is now ${states[wrong]}, which this sentence gets wrong: "${sentence.slice(0, 120)}"` : `no condition in this sentence is at ${wrong}: "${sentence.slice(0, 120)}"`
  }
  return null
}

// Used when the model is unavailable or keeps breaking the rules.
export function plainBriefing(f) {
  const short = (lines, n) => { const names = lines.map(l => l.split('. ')[0]); return names.slice(0, n).join('; ') + (names.length > n ? `; and ${names.length - n} more` : '') }
  return [
    `Bottom line: ${f.bottomLine}`,
    `Changed: ${f.changed.length ? short(f.changed, 4) : f.previous ? 'nothing' : 'this is the first briefing'}.`,
    `Unchanged: ${f.unchanged.length ? short(f.unchanged, 3) : 'nothing else is at watch or worse'}.`,
    ...(f.caution ? [`Caution: ${f.caution}`] : []),
  ].join('\n')
}

export async function askModel(prompt, { key, fetchImpl = fetch }) {
  const r = await fetchImpl('https://api.1min.ai/api/chat-with-ai', {
    method: 'POST', signal: AbortSignal.timeout(40000),
    headers: { 'Content-Type': 'application/json', 'API-KEY': key },
    body: JSON.stringify({ type: 'CHAT', model: MODEL, promptObject: { prompt, isMixed: false } }),
  })
  if (!r.ok) throw new Error(`1min.ai HTTP ${r.status}`)
  const text = (await r.json())?.aiRecord?.aiRecordDetail?.resultObject?.[0]
  if (!text) throw new Error('1min.ai returned no text')
  return String(text).replace(/\*\*/g, '').trim()
}

// ask(prompt) returns the draft. Three tries, then the plain version.
export async function writeBriefing(facts, ask) {
  const faults = []
  for (let i = 0; i < 3; i++) {
    try {
      const draft = (await ask(buildPrompt(facts, faults.at(-1)))).replace(/^Bottom line:.*\n+/i, '').replace(/\n*Caution:[^]*$/, '').replace(/\s*\bUnchanged:/, '\nUnchanged:').trim()
      const text = [`Bottom line: ${facts.bottomLine}`, draft, ...(facts.caution ? [`Caution: ${facts.caution}`] : [])].join('\n')
      const fault = draftFault(text, facts)
      if (!fault) return { text, model: MODEL, faults }
      faults.push(fault)
    } catch (e) { faults.push(e.message) }
  }
  return { text: plainBriefing(facts), model: PLAIN, faults }
}

// Writes and stores a briefing if a reading changed since the last one. The very first is a starting point.
export async function runBriefing({ registry, db, states, asOf, ask }) {
  const [last] = await db.select('contagion_briefings?select=as_of,last_event:inputs->last_event&order=id.desc&limit=1')
  const events = await db.select(`contagion_events?select=id,kind,subject_id,as_of,from_state,to_state,detail&order=id.${last ? `asc&id=gt.${last.last_event}` : 'desc&limit=1'}`)
  const facts = briefingFacts({ registry, states, events: last ? events : [], asOf, previous: last?.as_of })
  if (last && !facts.changed.length) return { written: false }
  const { text, model, faults } = await writeBriefing(facts, ask)
  await db.insert('contagion_briefings', [{ as_of: asOf, text, model, inputs: { last_event: Math.max(last?.last_event ?? 0, ...events.map(e => e.id)), facts, rejected: faults } }])
  return { written: true, text, model, faults }
}
