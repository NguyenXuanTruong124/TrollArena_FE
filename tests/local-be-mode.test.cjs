const { test } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

test('dev:local keeps login and server management on local BE despite stale VM settings', async () => {
  const { createDevApiProxies } = await import('../dev-api-proxy.js')
  const { createServer } = await import('vite')
  const received = []
  const local = http.createServer(async (req, res) => {
    let raw = ''; for await (const chunk of req) raw += chunk
    received.push({ url: req.url, auth: req.headers.authorization, origin: req.headers.origin, body: raw })
    res.setHeader('Content-Type', 'application/json')
    // Mirror the real BE's origin policy: the FE origin is allowed, not BE's own port.
    if (req.headers.origin && req.headers.origin !== 'http://localhost:5173') { res.writeHead(403); res.end('{}'); return }
    if (req.url === '/api/auth/login') { res.end(JSON.stringify({ accessToken: 'local-admin-only' })); return }
    if (req.headers.authorization !== 'Bearer local-admin-only') { res.writeHead(401); res.end('{}'); return }
    res.end(JSON.stringify({ backend: true, rooms: [], managementConnection: { mode: 'remote', target: 'https://vm.example.test' } }))
  })
  await new Promise(r => local.listen(0, '127.0.0.1', r))
  const origin = 'http://127.0.0.1:' + local.address().port
  let vite
  try {
    const env = { DEV_LOCAL_API_TARGET: origin, DEV_API_TARGET: 'http://127.0.0.1:1', VITE_API_BASE_URL: 'https://wrong.example.test', DEV_VM_API_TARGET: 'https://wrong.example.test' }
    const proxy = createDevApiProxies(env, { localOnly: true })
    assert.equal(proxy['/api'].target, origin)
    assert.equal(createDevApiProxies({}, { localOnly: true })['/api'].target, 'http://127.0.0.1:3000')
    assert.throws(() => createDevApiProxies({}, { localOnly: true, vmOnly: true }))
    vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true }, server: { host: '127.0.0.1', port: 0, open: false, proxy } })
    await vite.listen(); const url = 'http://127.0.0.1:' + vite.httpServer.address().port
    let r = await fetch(url + '/api/auth/login', { method: 'POST', headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'local-admin', password: 'local-fixture', clientType: 'web' }) })
    assert.equal(r.status, 200); const auth = await r.json()
    r = await fetch(url + '/api/admin/server-manager/overview', { headers: { Origin: 'http://localhost:5173', Authorization: 'Bearer ' + auth.accessToken } })
    assert.equal(r.status, 200); assert.equal((await r.json()).managementConnection.mode, 'remote')
    assert.deepEqual(received.map(r => r.url), ['/api/auth/login', '/api/admin/server-manager/overview'])
    assert(received.every(r => r.origin === 'http://localhost:5173'))
    assert.equal(received[1].auth, 'Bearer local-admin-only')
    r = await fetch(url + '/api/admin/server-manager/overview', { headers: { Origin: 'https://untrusted.example.test', Authorization: 'Bearer local-admin-only' } })
    assert.equal(r.status, 403); await r.body.cancel()
  } finally {
    await vite?.close(); local.closeAllConnections(); await new Promise(r => local.close(r))
  }
})

test('actual dev:local Vite mode boots and chooses local BE without a reserved-mode error', async () => {
  const { resolveConfig } = await import('vite')
  const root = path.resolve(__dirname, '..')
  const saved = Object.fromEntries(['DEV_LOCAL_API_TARGET', 'DEV_API_TARGET', 'VITE_API_BASE_URL'].map(k => [k, process.env[k]]))
  try {
    process.env.DEV_LOCAL_API_TARGET = 'http://127.0.0.1:3099'
    process.env.DEV_API_TARGET = 'https://old.example.test'
    process.env.VITE_API_BASE_URL = 'https://old.example.test'
    const config = await resolveConfig({ root, mode: 'local-be', logLevel: 'silent' }, 'serve')
    assert.equal(config.server.proxy['/api'].target, 'http://127.0.0.1:3099')
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['dev:local'], 'vite --mode local-be')
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts.dev, 'vite --mode local-be')
  } finally {
    for (const [key, value] of Object.entries(saved)) { if (value === undefined) delete process.env[key]; else process.env[key] = value }
  }
})
