import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import handler from '../../api/contagion.js'

const call = async ({ method = 'GET', query = {}, headers = {}, body } = {}) => {
  const res = { setHeader() {}, status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
  await handler({ method, query, headers, body }, res)
  return res
}
const cookie = `dashboard_auth=${createHash('sha256').update('pw').digest('hex')}`

test('contagion data needs a sign-in, and ingestion needs the job secret', async () => {
  for (const k of ['DASHBOARD_PASSWORD', 'SNAPSHOT_SECRET', 'CONTAGION_LOCAL_DEV', 'SUPABASE_URL']) delete process.env[k]
  // The public project has no password set: nothing gets in.
  assert.equal((await call()).code, 401)
  assert.equal((await call({ headers: { cookie, authorization: 'Bearer undefined' } })).code, 401)
  Object.assign(process.env, { DASHBOARD_PASSWORD: 'pw', SNAPSHOT_SECRET: 's', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' })
  assert.equal((await call({ headers: { cookie: 'dashboard_auth=wrong' } })).code, 401)
  assert.equal((await call({ headers: { authorization: 'Bearer wrong' } })).code, 401)
  assert.equal((await call({ method: 'POST', query: { action: 'ingest' }, headers: { cookie } })).code, 401)
  assert.equal((await call({ method: 'POST', query: { action: 'manual' }, headers: { cookie }, body: {} })).code, 400)
})

test('hiding a note keeps the row and needs a sign-in', async t => {
  Object.assign(process.env, { DASHBOARD_PASSWORD: 'pw', SNAPSHOT_SECRET: 's', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' })
  const sent = []
  t.mock.method(globalThis, 'fetch', async (url, o) => { sent.push([o.method, url, o.body]); return new Response('') })
  const hide = (id, headers = { cookie }) => call({ method: 'POST', query: { action: 'hide-note' }, headers, body: { id } })
  assert.equal((await hide(7, {})).code, 401)
  for (const bad of ['7 or 1=1', 0, undefined]) assert.equal((await hide(bad)).code, 400)
  assert.equal(sent.length, 0)
  assert.equal((await hide(7)).code, 200)
  assert.deepEqual(sent, [['PATCH', 'https://db.test/rest/v1/contagion_annotations?id=eq.7', '{"hidden":true}']])
})
