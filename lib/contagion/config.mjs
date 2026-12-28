// Loads and validates the contagion YAML config. Build and test time only: the
// app and API import the compiled registry.mjs, so they never parse YAML.
import fs from 'node:fs'
import path from 'node:path'
import Ajv from 'ajv'
import { parseDocument } from 'yaml'

const KINDS = { series: 'series', indicators: 'indicator', nodes: 'node', forks: 'fork', scenarios: 'scenario', episodes: 'episode' }
const STATES = ['watch', 'stress', 'break']

// Scenario files hold one scenario each; every other file holds a list.
function readEntries(root, dir, errors) {
  const folder = path.join(root, dir)
  const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter(f => /\.ya?ml$/.test(f)).sort() : []
  return files.flatMap(name => {
    const file = `${dir}/${name}`
    const doc = parseDocument(fs.readFileSync(path.join(folder, name), 'utf8'))
    if (doc.errors.length) {
      errors.push(...doc.errors.map(e => `${file}: not valid YAML: ${e.message.split('\n')[0]}`))
      return []
    }
    const data = doc.toJS()
    if (dir === 'scenarios') return [{ file, value: data }]
    if (!Array.isArray(data)) {
      errors.push(`${file}: must be a list of entries, each starting with "- id:"`)
      return []
    }
    return data.map(value => ({ file, value }))
  })
}

function schemaValidators(root) {
  const ajv = new Ajv({ allErrors: true, strict: true, strictRequired: false, strictTypes: false })
  const load = n => JSON.parse(fs.readFileSync(path.join(root, 'schema', `${n}.json`), 'utf8'))
  ajv.addSchema(load('common'))
  return Object.fromEntries(Object.entries(KINDS).map(([dir, name]) => [dir, ajv.compile(load(name))]))
}

const describe = e => {
  const extra = e.params?.additionalProperty ? ` ("${e.params.additionalProperty}")${/[^a-z_]/.test(e.params.additionalProperty) ? ' - put text containing a comma in quotes' : ''}`
    : e.params?.allowedValues ? ` (${e.params.allowedValues.join(', ')})` : ''
  return `${e.instancePath || 'entry'} ${e.message}${extra}`
}

function conditionRefs(c) {
  if (!c) return []
  if (c.all || c.any) return (c.all ?? c.any).flatMap(conditionRefs)
  return [c.indicator ? { indicators: c.indicator } : { nodes: c.node }]
}

function hasCycle(nodes, edges) {
  const left = new Set(nodes)
  for (;;) {
    const free = [...left].filter(n => !edges.some(e => e.to === n && left.has(e.from)))
    if (!free.length) return left.size > 0
    free.forEach(n => left.delete(n))
  }
}

// Rules a JSON Schema cannot express: references, threshold order, rule feasibility, chain shape.
function checkMeaning(reg, where, errors) {
  const fail = (kind, id, msg) => errors.push(`${where[kind][id]}: ${id}: ${msg}`)
  const known = (kind, id, target, ref) => {
    if (reg[target][ref]) return true
    fail(kind, id, `refers to ${target} "${ref}", which does not exist`)
    return false
  }
  const checkCondition = (kind, id, c) => {
    if (!c) return
    if (c.all || c.any) return (c.all ?? c.any).forEach(x => checkCondition(kind, id, x))
    conditionRefs(c).forEach(r => Object.entries(r).forEach(([t, ref]) => known(kind, id, t, ref)))
    if (c.side && reg.indicators[c.indicator] && !reg.indicators[c.indicator].thresholds?.[c.side]) fail(kind, id, `indicator "${c.indicator}" has no ${c.side} thresholds`)
  }

  for (const [id, s] of Object.entries(reg.series)) {
    if (s.stale_after_days < s.expected_lag_days) fail('series', id, 'stale_after_days is shorter than expected_lag_days, so it would always look stale')
    if ((s.adapter === 'manual') !== (s.status === 'manual')) fail('series', id, 'adapter and status must both be "manual", or neither')
  }

  for (const [id, ind] of Object.entries(reg.indicators)) {
    ind.inputs.forEach(i => known('indicators', id, 'series', i.series))
    if (ind.inputs.length > 1 && !ind.combine) fail('indicators', id, 'has several inputs but no "combine"')
    if (ind.inputs.length === 1 && ind.combine) fail('indicators', id, '"combine" needs at least two inputs')
    if (['ratio', 'change_correlation'].includes(ind.combine) && ind.inputs.length !== 2) fail('indicators', id, `"${ind.combine}" needs exactly two inputs`)
    if ((ind.combine === 'change_correlation') !== (ind.transform.type === 'rolling')) fail('indicators', id, 'change_correlation and the "rolling" transform must be used together')
    for (const [side, ladder] of Object.entries(ind.thresholds ?? {})) {
      const sign = side === 'high' ? 1 : -1
      for (const key of ['value', 'percentile']) {
        const v = STATES.map(s => ladder[s][key]).filter(x => x != null)
        if (v.some((x, i) => i && (x - v[i - 1]) * sign <= 0)) fail('indicators', id, `${side} thresholds must get more extreme from watch to break`)
      }
      if (STATES.some(s => ladder[s].percentile != null) && !ind.history) fail('indicators', id, 'percentile thresholds need "history"')
    }
  }

  for (const [id, node] of Object.entries(reg.nodes)) {
    const keys = node.indicators.filter(i => i.role === 'key')
    if (new Set(node.indicators.map(i => i.id)).size < node.indicators.length) fail('nodes', id, 'lists the same indicator twice')
    if (!keys.length) fail('nodes', id, 'needs at least one key indicator')
    if (node.rule.count > keys.length) fail('nodes', id, `rule needs ${node.rule.count} key indicators but only ${keys.length} are listed`)
    for (const ref of node.indicators) {
      if (!known('nodes', id, 'indicators', ref.id)) continue
      const ind = reg.indicators[ref.id]
      if (!ind.thresholds?.[ref.side]) fail('nodes', id, `indicator "${ref.id}" has no ${ref.side} thresholds`)
      if (ref.role === 'key' && ind.inputs.some(i => reg.series[i.series]?.confidence === 'low')) fail('nodes', id, `"${ref.id}" uses low-confidence data, so it can only be supporting`)
    }
  }

  for (const [id, fork] of Object.entries(reg.forks)) {
    fork.shows.forEach(i => known('forks', id, 'indicators', i))
    fork.branches.forEach(b => {
      checkCondition('forks', id, b.when)
      conditionRefs(b.when).forEach(r => { if (r.indicators && !fork.shows.includes(r.indicators)) fail('forks', id, `branch "${b.id}" tests "${r.indicators}" but "shows" does not list it`) })
    })
  }

  for (const [id, s] of Object.entries(reg.scenarios)) {
    const { nodes, edges } = s.chain
    nodes.forEach(n => known('scenarios', id, 'nodes', n))
    s.forks.forEach(f => known('scenarios', id, 'forks', f))
    for (const e of edges) {
      for (const n of [e.from, e.to]) if (!nodes.includes(n)) fail('scenarios', id, `edge ${e.from} -> ${e.to} uses "${n}", which is not in chain.nodes`)
      if (e.lag_days[0] > e.lag_days[1]) fail('scenarios', id, `edge ${e.from} -> ${e.to}: lag_days must be [min, max]`)
      checkCondition('scenarios', id, e.confirms_if)
    }
    if (new Set(edges.map(e => `${e.from}>${e.to}`)).size < edges.length) fail('scenarios', id, 'lists the same edge twice')
    nodes.filter(n => !edges.some(e => e.from === n || e.to === n)).forEach(n => fail('scenarios', id, `node "${n}" is not connected to any edge`))
    if (hasCycle(nodes, edges)) fail('scenarios', id, 'the chain loops back on itself')
    s.falsifiers.forEach(f => checkCondition('scenarios', id, f.when))
    checkCondition('scenarios', id, s.trigger?.when)
    if (s.trigger?.same_dates && conditionRefs(s.trigger.when).some(r => r.nodes)) fail('scenarios', id, 'a trigger with same_dates can only test indicators, not nodes')
    if (s.trigger?.needs > nodes.length) fail('scenarios', id, `trigger needs ${s.trigger.needs} conditions but the chain has ${nodes.length}`)
    s.analogs.forEach(a => { if (a.start > a.end) fail('scenarios', id, `analog "${a.name}" ends before it starts`) })
    for (const i of [...(s.amplifiers ?? []), ...(s.dampeners ?? [])]) if (i.node) known('scenarios', id, 'nodes', i.node)
  }

  for (const [id, e] of Object.entries(reg.episodes)) {
    if (e.start > e.acute.date || e.acute.date > e.end) fail('episodes', id, 'the acute date must fall between start and end')
    e.expected.forEach(n => known('episodes', id, 'nodes', n))
    for (const { fork, branch } of e.forks ?? []) if (known('episodes', id, 'forks', fork) && !reg.forks[fork].branches.some(b => b.id === branch)) fail('episodes', id, `fork "${fork}" has no branch "${branch}"`)
  }
}

export function loadConfig(root) {
  const errors = []
  const validate = schemaValidators(root)
  const reg = {}, where = {}
  for (const dir of Object.keys(KINDS)) {
    reg[dir] = {}
    where[dir] = {}
    for (const { file, value } of readEntries(root, dir, errors)) {
      const label = `${file}: ${value?.id ?? '(no id)'}`
      if (!validate[dir](value)) {
        errors.push(...validate[dir].errors.map(e => `${label}: ${describe(e)}`))
        continue
      }
      if (reg[dir][value.id]) {
        errors.push(`${label}: id already used in ${where[dir][value.id]}`)
        continue
      }
      reg[dir][value.id] = value
      where[dir][value.id] = file
    }
  }
  // Broken entries are missing from reg, so reference checks would only add noise.
  if (!errors.length) checkMeaning(reg, where, errors)
  return { registry: reg, errors: [...new Set(errors)] }
}

export const compile = registry =>
  `// GENERATED from contagion/*.yaml by scripts/contagion-build.mjs. Do not edit.\nexport default ${JSON.stringify(registry, null, 1)}\n`
