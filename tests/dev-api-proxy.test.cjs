const {test} = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')

test('local Vite forwards login and authenticated API across localhost origins without weakening BE auth', async () => {
  const {createServer} = await import('vite')
  const {createDevApiProxy} = await import('../dev-api-proxy.js')
  const received = []
  let upstreamOrigin
  const upstream = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    received.push({url: req.url, origin: req.headers.origin, authorization: req.headers.authorization})
    res.setHeader('Content-Type', 'application/json')
    if (req.headers.origin !== upstreamOrigin) { res.writeHead(403); res.end('{}'); return }
    if (req.url === '/api/auth/login' && req.method === 'POST') {
      assert.equal(JSON.parse(body).clientType, 'web')
      res.end(JSON.stringify({accessToken: 'test-session'})); return
    }
    if (req.headers.authorization !== 'Bearer test-session') { res.writeHead(401); res.end('{}'); return }
    res.end(JSON.stringify({role: 'admin'}))
  })
  await new Promise(resolve => upstream.listen(0, '127.0.0.1', resolve))
  upstreamOrigin = 'http://127.0.0.1:' + upstream.address().port
  let vite
  try {
    vite = await createServer({configFile: false, appType: 'custom', logLevel: 'silent',
      optimizeDeps: {noDiscovery: true},
      server: {host: '127.0.0.1', port: 0, open: false,
        proxy: {'/api': createDevApiProxy({DEV_API_TARGET: upstreamOrigin})}}})
    await vite.listen()
    const base = 'http://127.0.0.1:' + vite.httpServer.address().port
    for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5175']) {
      const login = await fetch(base + '/api/auth/login', {method: 'POST',
        headers: {Origin: origin, 'Content-Type': 'application/json'},
        body: JSON.stringify({username: 'test', password: 'test', clientType: 'web'})})
      assert.equal(login.status, 200)
      const session = await login.json()
      const me = await fetch(base + '/api/users/me?check=1', {headers: {Origin: origin, Authorization: 'Bearer ' + session.accessToken}})
      assert.equal(me.status, 200)
      assert.equal((await me.json()).role, 'admin')
    }
    const denied = await fetch(base + '/api/admin/server-manager/overview')
    assert.equal(denied.status, 401)
    assert(received.every(req => req.origin === upstreamOrigin))
    assert(received.some(req => req.url === '/api/users/me?check=1' && req.authorization === 'Bearer test-session'))
  } finally {
    if (vite) await vite.close()
    await new Promise(resolve => upstream.close(resolve))
  }
})

test('development backend override is explicit and defaults to public BE', async () => {
  const {createDevApiProxy} = await import('../dev-api-proxy.js')
  assert.equal(createDevApiProxy().target, 'https://api-capstone-mini.kaelvercula.me')
  assert.equal(createDevApiProxy({VITE_API_BASE_URL: 'http://localhost:3000'}).target, 'http://localhost:3000')
  assert.equal(createDevApiProxy({DEV_API_TARGET: 'http://localhost:3001', VITE_API_BASE_URL: 'https://example.com'}).target, 'http://localhost:3001')
  assert.throws(() => createDevApiProxy({DEV_API_TARGET: 'file:///tmp/api'}))
  assert.throws(() => createDevApiProxy({DEV_API_TARGET: 'https://user:password@example.com'}))
})
