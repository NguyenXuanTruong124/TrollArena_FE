const {test} = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')

async function fixture(run) {
  const {createServer} = await import('vite')
  const {createDevApiProxies} = await import('../dev-api-proxy.js')
  const localCalls = [], vmCalls = []
  let localOrigin, vmOrigin
  const local = http.createServer((req, res) => {
    localCalls.push(req.url)
    res.setHeader('Content-Type', 'application/json')
    if (req.url.startsWith('/api/admin/server-manager')) { res.writeHead(404); res.end('{}'); return }
    res.end(JSON.stringify({source: 'local'}))
  })
  const vm = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    vmCalls.push({url: req.url, origin: req.headers.origin, authorization: req.headers.authorization, body})
    res.setHeader('Content-Type', 'application/json')
    if (req.headers.origin !== vmOrigin) { res.writeHead(403); res.end('{}'); return }
    if (req.url === '/api/auth/login') { res.end(JSON.stringify({accessToken: 'vm-admin'})); return }
    if (req.headers.authorization === 'Bearer vm-player') { res.writeHead(403); res.end('{}'); return }
    if (req.headers.authorization !== 'Bearer vm-admin') { res.writeHead(401); res.end('{}'); return }
    if (req.url.endsWith('/download')) {
      res.setHeader('Content-Type', 'application/zip'); res.end('zip-test'); return
    }
    res.end(JSON.stringify({source: 'vm', backend: true, role: 'admin'}))
  })
  await new Promise(resolve => local.listen(0, '127.0.0.1', resolve))
  await new Promise(resolve => vm.listen(0, '127.0.0.1', resolve))
  localOrigin = 'http://127.0.0.1:' + local.address().port
  vmOrigin = 'http://127.0.0.1:' + vm.address().port
  const servers = []
  try {
    await run({localCalls, vmCalls, localOrigin, vmOrigin, start: async vmOnly => {
      const vite = await createServer({configFile: false, appType: 'custom', logLevel: 'silent',
        optimizeDeps: {noDiscovery: true}, server: {host: '127.0.0.1', port: 0, open: false,
          proxy: createDevApiProxies({DEV_API_TARGET: localOrigin, VITE_API_BASE_URL: localOrigin,
            DEV_SERVER_MANAGER_API_TARGET: vmOnly ? localOrigin : vmOrigin,
            DEV_VM_API_TARGET: vmOrigin}, {vmOnly})}})
      servers.push(vite); await vite.listen()
      return 'http://127.0.0.1:' + vite.httpServer.address().port
    }})
  } finally {
    for (const vite of servers) await vite.close()
    for (const server of [local, vm]) {
      server.closeAllConnections(); await new Promise(resolve => server.close(resolve))
    }
  }
}

test('management goes to VM while application APIs remain on local BE', () => fixture(async ({start, localCalls, vmCalls}) => {
  const base = await start(false)
  const prefix = '/api/admin/server-manager'
  const headers = {Origin: 'http://localhost:5173', Authorization: 'Bearer vm-admin'}
  assert.equal((await (await fetch(base + '/api/users/me')).json()).source, 'local')
  for (const route of ['/overview', '/jobs/' + 'a'.repeat(32)]) {
    const response = await fetch(base + prefix + route, {headers})
    assert.equal(response.status, 200); assert.equal((await response.json()).source, 'vm')
  }
  const submit = await fetch(base + prefix + '/jobs', {method: 'POST',
    headers: {...headers, 'Content-Type': 'application/json'}, body: JSON.stringify({target: 'GAME', action: 'Branches'})})
  assert.equal(submit.status, 200)
  const download = await fetch(base + prefix + '/client-builds/test/download', {headers})
  assert.equal(download.headers.get('Content-Type'), 'application/zip')
  assert.equal(await download.text(), 'zip-test')
  assert.equal((await fetch(base + prefix + '/overview')).status, 401)
  assert.equal((await fetch(base + prefix + '/overview', {headers: {Authorization: 'Bearer vm-player'}})).status, 403)
  assert.deepEqual(localCalls, ['/api/users/me'])
  assert(vmCalls.some(c => c.authorization === 'Bearer vm-admin' && c.body.includes('Branches')))
}))

test('VM mode ignores local overrides for login and management and preserves VM role checks', () => fixture(async ({start, localCalls}) => {
  const base = await start(true)
  for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
    const login = await fetch(base + '/api/auth/login', {method: 'POST',
      headers: {Origin: origin, 'Content-Type': 'application/json'}, body: JSON.stringify({clientType: 'web'})})
    assert.equal(login.status, 200)
    const session = await login.json()
    const response = await fetch(base + '/api/admin/server-manager/overview', {
      headers: {Origin: origin, Authorization: 'Bearer ' + session.accessToken}})
    assert.equal(response.status, 200); assert.equal((await response.json()).backend, true)
  }
  assert.equal((await fetch(base + '/api/admin/server-manager/overview', {headers: {Authorization: 'Bearer local-only'}})).status, 401)
  assert.deepEqual(localCalls, [])
}))

test('management defaults to public VM regardless of local API settings; invalid origins are rejected', async () => {
  const {createDevApiProxies} = await import('../dev-api-proxy.js')
  const result = createDevApiProxies({DEV_API_TARGET: 'http://localhost:3000'})
  assert.equal(result['/api'].target, 'http://localhost:3000')
  assert.equal(result['/api/admin/server-manager'].target, 'https://api-capstone-mini.kaelvercula.me')
  assert.throws(() => createDevApiProxies({DEV_SERVER_MANAGER_API_TARGET: 'https://admin:secret@example.com'}))
  assert.throws(() => createDevApiProxies({DEV_VM_API_TARGET: 'file:///api'}, {vmOnly: true}))
})



test('real Vite config and dev:vm command wire VM mode for both API routes', async () => {
  const fs = require('node:fs'), path = require('node:path')
  const {resolveConfig} = await import('vite')
  const root = path.resolve(__dirname, '..')
  const names = ['DEV_API_TARGET', 'VITE_API_BASE_URL', 'DEV_SERVER_MANAGER_API_TARGET', 'DEV_VM_API_TARGET']
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]))
  try {
    process.env.DEV_API_TARGET = 'http://localhost:3000'
    process.env.VITE_API_BASE_URL = 'http://localhost:3001'
    process.env.DEV_SERVER_MANAGER_API_TARGET = 'http://localhost:3002'
    process.env.DEV_VM_API_TARGET = 'https://vm.example.test'
    const config = await resolveConfig({root, configFile: path.join(root, 'vite.config.js'), mode: 'vm'}, 'serve')
    assert.equal(config.server.proxy['/api'].target, 'https://vm.example.test')
    assert.equal(config.server.proxy['/api/admin/server-manager'].target, 'https://vm.example.test')
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['dev:vm'], 'vite --mode vm')
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name]
      else process.env[name] = previous[name]
    }
  }
})
