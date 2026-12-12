const {test, before, after, beforeEach} = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const path = require('node:path')
let vite, upstream, manager, ApiError, requests = [], status, body, type
const globals = new Map(['sessionStorage', 'localStorage', 'window'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
before(async () => {
  const {createServer} = await import('vite')
  const storage = () => { const data = new Map(); return {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key)} }
  Object.defineProperty(globalThis, 'sessionStorage', {value: storage(), configurable: true})
  Object.defineProperty(globalThis, 'localStorage', {value: storage(), configurable: true})
  Object.defineProperty(globalThis, 'window', {value: {location: {hostname: 'localhost'}, dispatchEvent: () => true}, configurable: true})
  upstream = http.createServer(async (req, res) => {
    let text = ''; for await (const chunk of req) text += chunk
    requests.push({url: req.url, authorization: req.headers.authorization, body: text})
    res.writeHead(status, {'Content-Type': type})
    res.end(type.includes('json') ? JSON.stringify(body) : body)
  })
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve))
  const root = path.resolve(__dirname, '..')
  vite = await createServer({root, logLevel: 'silent', server: {open: false}, optimizeDeps: {noDiscovery: true}})
  const client = await vite.ssrLoadModule('/src/services/axiosInstance.js')
  const module = await vite.ssrLoadModule('/src/services/serverManagerService.js')
  client.default.defaults.baseURL = 'http://127.0.0.1:' + upstream.address().port
  manager = module.default; ApiError = module.ServerManagerApiError
})
after(async () => {
  await vite?.close(); if (upstream?.listening) {upstream.closeAllConnections(); await new Promise(r => upstream.close(r))}
  for (const [key, descriptor] of globals) {if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]}
})
beforeEach(() => {
  sessionStorage.setItem('access_token', 'fixture-admin'); sessionStorage.setItem('auth_expires_at', String(Date.now() + 60000))
  status = 200; type = 'application/json'; body = {backend: true, rooms: [], apps: {}}; requests = []
})
test('browser service sends BE-native management path with its normal login token', async () => {
  assert.equal((await manager.overview()).backend, true)
  assert.deepEqual(requests, [{url: '/api/admin/server-manager/overview', authorization: 'Bearer fixture-admin', body: ''}])
})
test('HTML or unrelated JSON is rejected rather than displayed as an offline server', async () => {
  type = 'text/html'; body = '<html>FE fallback</html>'
  await assert.rejects(manager.overview(), error => error instanceof ApiError && error.message.includes('BE API address'))
  type = 'application/json'; body = {message: 'unrelated API'}
  await assert.rejects(manager.overview(), error => error instanceof ApiError)
})
test('old BE without the controller reports a deployment requirement', async () => {
  status = 404; body = {message: 'Cannot GET /api/admin/server-manager/overview'}
  await assert.rejects(manager.overview(), error => error instanceof ApiError && error.message.includes('Deploy the updated BE'))
})
test('unavailable VM agent is distinguished from an unreachable backend', async () => {
  status = 503; body = {message: 'Server management agent is unavailable'}
  await assert.rejects(manager.overview(), error => error instanceof ApiError && error.message.includes('backend is reachable'))
})
test('role denial retains the BE status instead of being disguised as missing API', async () => {
  status = 403; body = {message: 'Administrator access required'}
  await assert.rejects(manager.overview(), error => !(error instanceof ApiError) && error.response.status === 403)
})

test('an existing BE controller with a missing agent route is not blamed on BE deployment', async () => {
  status = 404; body = {message: 'Server management request failed (HTTP 404)'}
  await assert.rejects(manager.overview(), error => error instanceof ApiError && error.message.includes('agent configuration') && !error.message.includes('Deploy the updated BE'))
})

test('remote VM management failures explain the local BE configuration problem without losing HTTP status', async () => {
  for (const message of ['Remote VM management is unavailable', 'Remote VM sign-in failed. Check server-side management credentials.', 'The configured VM account requires administrator access.']) {
    status = message.startsWith('The configured') ? 403 : 503; body = { message }
    await assert.rejects(manager.overview(), error => error instanceof ApiError && error.message === message && error.response.status === status)
    await assert.rejects(manager.submit({ target: 'GAME', action: 'Branches' }), error => error instanceof ApiError && error.message === message && error.response.status === status)
  }
})
