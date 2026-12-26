// Máy chủ thử CHỈ cho test: chuyển /rest sang PostgREST, giả lập auth, storage và Resend.
import http from 'http'
import crypto from 'crypto'
import { execFileSync } from 'child_process'
const SECRET = 'test-secret-test-secret-test-secret-123'
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
export const jwt = (p) => { const h = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ exp: 2e9, ...p }); return h + '.' + crypto.createHmac('sha256', SECRET).update(h).digest('base64url') }
const sql = (q) => execFileSync('psql', ['-h', '/tmp/bsdb', '-p', '5499', '-U', 'postgres', '-tAqc', q]).toString().trim()
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`
const outbox = [], files = {}
const env = { SUPABASE_URL: 'http://localhost:54321', SUPABASE_SERVICE_ROLE_KEY: jwt({ role: 'service_role' }), RESEND_API_KEY: 'test', EMAIL_FROM: 'shop@test.vn', RESEND_API_URL: 'http://localhost:54321/resend', SITE_URL: 'http://localhost:4173' }
globalThis.Deno = { env: { get: (k) => env[k] } }
const { handler } = await import('../supabase/functions/send-email/index.ts')
const session = (id, email) => ({ access_token: jwt({ role: 'authenticated', sub: id, email }), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: id, user: { id, email, aud: 'authenticated', role: 'authenticated' } })

http.createServer(async (req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { ...cors, 'content-type': type }); res.end(type === 'application/json' ? JSON.stringify(body) : body) }
  if (req.method === 'OPTIONS') return send(200, {})
  const chunks = []; for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks), url = new URL(req.url, 'http://x'), p = url.pathname
  try {
    if (p.startsWith('/rest/v1/')) {
      const headers = { ...req.headers }; delete headers.host; delete headers.apikey; delete headers.connection; delete headers['content-length']
      const r = await fetch('http://localhost:3000' + req.url.slice(8), { method: req.method, headers, body: raw.length ? raw : undefined })
      const out = Buffer.from(await r.arrayBuffer())
      res.writeHead(r.status, { ...cors, 'content-type': r.headers.get('content-type') ?? 'application/json', ...(r.headers.get('content-range') && { 'content-range': r.headers.get('content-range') }) }); return res.end(out)
    }
    if (p === '/auth/v1/signup' || p === '/auth/v1/token') {
      const b = JSON.parse(raw)
      if (p.endsWith('signup')) sql(`insert into auth.users(email,password,raw_user_meta_data) values (${lit(b.email)},${lit(b.password)},${lit(JSON.stringify(b.data ?? {}))}::jsonb)`)
      const id = sql(`select id from auth.users where email=${lit(b.email)} and password=${lit(b.password)}`)
      return id ? send(200, session(id, b.email)) : send(400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' })
    }
    if (p.startsWith('/auth/v1/')) return send(200, {})
    if (p.startsWith('/storage/v1/object/public/')) return files[p.split('/public/')[1]] ? send(200, files[p.split('/public/')[1]], 'image/png') : send(404, {})
    if (p.startsWith('/storage/v1/object/')) {
      const ok = await fetch('http://localhost:3000/rpc/is_admin', { method: 'POST', headers: { authorization: req.headers.authorization, 'content-type': 'application/json' }, body: '{}' }).then((r) => r.json())
      if (ok !== true) return send(403, { message: 'denied' })
      const key = p.split('/object/')[1], s = raw.indexOf('\r\n\r\n', raw.indexOf('filename=')); files[key] = raw.subarray(s + 4, raw.lastIndexOf('\r\n--'))
      return send(200, { Key: key, Id: key })
    }
    if (p === '/functions/v1/send-email') { const r = await handler(new Request('http://x', { method: 'POST' })); return send(r.status, await r.json()) }
    if (p === '/resend/emails') { outbox.push(JSON.parse(raw)); return send(200, { id: 'x' }) }
    if (p === '/outbox') return send(200, outbox)
    send(404, {})
  } catch (e) { send(500, { message: String(e) }) }
}).listen(54321)
console.log(jwt({ role: 'anon' }))
