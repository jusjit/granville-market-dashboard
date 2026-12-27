import { useEffect, useMemo, useState } from 'react'
import { contagionApi } from '../../lib/contagion'

const cache = new Map()

// Chart lines for a list of indicator ids, cut off at `to` when replaying a past date. Kept for the life of the page; stored values change twice a day.
export function useLines(ids, { from, to } = {}) {
  const path = `?view=lines&ids=${ids.map(encodeURIComponent).join(',')}${from ? `&from=${from}` : ''}`
  const [result, setResult] = useState({})
  useEffect(() => {
    let live = true
    if (!cache.has(path)) {
      const request = contagionApi(path).then(r => r.lines)
      cache.set(path, request)
      request.catch(() => cache.delete(path))
    }
    cache.get(path).then(lines => live && setResult({ path, lines }), e => live && setResult({ path, error: e.message }))
    return () => { live = false }
  }, [path])
  return useMemo(() => {
    if (result.path !== path) return {}
    if (!result.lines || !to) return result
    return { lines: Object.fromEntries(Object.entries(result.lines).map(([id, l]) => { const n = l.dates.filter(d => d <= to).length; return [id, { dates: l.dates.slice(0, n), values: l.values.slice(0, n) }] })) }
  }, [result, path, to])
}
