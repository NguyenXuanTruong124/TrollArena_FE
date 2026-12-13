const {test} = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')

async function fixture(run) {
  const {createServer} = await import('vite')
  const {createDevApiProxies} = await import('../dev-api-proxy.js')
  const received = {local: [], vm: []}, origins = {}, servers = [], vites = []
  for (const name of ['local', 'vm']) {
    const server = http.createServer(async (req, res) => {
      let body = ''; for await (const chunk of req) body += chunk
      received[name].push({url: req.url, origin: req.headers.origin, authorization: req.headers.authorization, body})
      res.setHeader('Content-Type', 'application/json')
      if (req.headers.origin !== origins[name]) { res.writeHead(403); res.end('{}'); return }
      if (req.url === '/api/auth/login') { res.end(JSON.stringify({accessToken: name + '-admin'})); return }
      if (req.headers.authorization === 'Bearer ' + name + '-player') { res.writeHead(403); res.end('{}'); return }
      if (req.headers.authorization !== 'Bearer ' + name + '-admin') { res.writeHead(401); res.end('{}'); return }
      if (req.url.endsWith('/download')) { res.setHeader('Content-Type', 'application/zip'); res.end('zip-test'); return }
      if (req.url === '/api/admin/server-manager/jobs' && req.method === 'POST') {
        res.writeHead(202); res.end(JSON.stringify({id: 'a'.repeat(32)})); return
      }
      res.end(JSON.stringify({source: name, backend: true, rooms: [], role: 'admin'}))
    })
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    servers.push(server); origins[name] = 'http://127.0.0.1:' + server.address().port
  }
  try {
    await run({received, origins, start: async vmOnly => {
      const vite = await createServer({configFile: false, appType: 'custom', logLevel: 'silent',
        optimizeDeps: {noDiscovery: true}, server: {host: '127.0.0.1', port: 0, open: false,
          proxy: createDevApiProxies({DEV_API_TARGET: origins.local, VITE_API_BASE_URL: origins.local,
            DEV_SERVER_MANAGER_API_TARGET: 'http://127.0.0.1:1', DEV_VM_API_TARGET: origins.vm}, {vmOnly})}})
      vites.push(vite); await vite.listen()
      return 'http://127.0.0.1:' + vite.httpServer.address().port
    }})
  } finally {
    for (const vite of vites) await vite.close()
    for (const server of servers) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) }
  }
}

test('login and native management use the same selected BE in normal and VM modes', () => fixture(async ({start, received}) => {
  for (const [vmOnly, name] of [[false, 'local'], [true, 'vm']]) {
    const base = await start(vmOnly)
    for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
      const login = await fetch(base + '/api/auth/login', {method: 'POST', headers: {Origin: origin, 'Content-Type': 'application/json'}, body: JSON.stringify({clientType: 'web'})})
      assert.equal(login.status, 200)
      const session = await login.json()
      const response = await fetch(base + '/api/admin/server-manager/overview', {headers: {Origin: origin, Authorization: 'Bearer ' + session.accessToken}})
      assert.equal(response.status, 200); assert.equal((await response.json()).source, name)
      assert.equal((await fetch(base + '/api/admin/server-manager/overview')).status, 401)
      assert.equal((await fetch(base + '/api/admin/server-manager/overview', {headers: {Authorization: 'Bearer ' + name + '-player'}})).status, 403)
      const foreign = name === 'local' ? 'vm-admin' : 'local-admin'
      assert.equal((await fetch(base + '/api/admin/server-manager/overview', {headers: {Authorization: 'Bearer ' + foreign}})).status, 401)
    }
  }
  assert(received.local.some(c => c.url === '/api/auth/login'))
  assert(received.vm.some(c => c.url === '/api/auth/login'))
}))

test('native BE job submission, polling and ZIP contract pass through Vite unchanged', () => fixture(async ({start, received}) => {
  const base = await start(true), prefix = '/api/admin/server-manager'
  const headers = {Origin: 'http://localhost:5173', Authorization: 'Bearer vm-admin'}
  const body = {target: 'GAME', action: 'Branches'}
  const submit = await fetch(base + prefix + '/jobs', {method: 'POST', headers: {...headers, 'Content-Type': 'application/json'}, body: JSON.stringify(body)})
  assert.equal(submit.status, 202); assert.equal((await submit.json()).id, 'a'.repeat(32))
  assert.equal((await fetch(base + prefix + '/jobs/' + 'a'.repeat(32), {headers})).status, 200)
  const zip = await fetch(base + prefix + '/client-builds/release/download', {headers})
  assert.equal(zip.headers.get('content-type'), 'application/zip'); assert.equal(await zip.text(), 'zip-test')
  assert.deepEqual(received.local, [])
  assert(received.vm.some(c => c.authorization === 'Bearer vm-admin' && c.body === JSON.stringify(body)))
}))

test('one BE origin owns every API and the obsolete separate-manager override is ignored', async () => {
  const {createDevApiProxies} = await import('../dev-api-proxy.js')
  const result = createDevApiProxies({DEV_API_TARGET: 'http://localhost:3000', DEV_SERVER_MANAGER_API_TARGET: 'https://other.example'})
  assert.deepEqual(Object.keys(result), ['/api'])
  assert.equal(result['/api'].target, 'http://localhost:3000')
  assert.equal(createDevApiProxies()['/api'].target, 'https://api-capstone-mini.kaelvercula.me')
  assert.throws(() => createDevApiProxies({DEV_API_TARGET: 'https://admin:secret@example.com'}))
})

test('real Vite config and dev:vm command wire every API to the VM BE', async () => {
  const fs = require('node:fs'), path = require('node:path')
  const {resolveConfig} = await import('vite')
  const root = path.resolve(__dirname, '..')
  const names = ['DEV_API_TARGET', 'VITE_API_BASE_URL', 'DEV_VM_API_TARGET']
  const previous = Object.fromEntries(names.map(name => [name, process.env[name]]))
  try {
    process.env.DEV_API_TARGET = 'http://localhost:3000'; process.env.VITE_API_BASE_URL = 'http://localhost:3001'; process.env.DEV_VM_API_TARGET = 'https://vm.example.test'
    const config = await resolveConfig({root, configFile: path.join(root, 'vite.config.js'), mode: 'vm'}, 'serve')
    assert.deepEqual(Object.keys(config.server.proxy), ['/api'])
    assert.equal(config.server.proxy['/api'].target, 'https://vm.example.test')
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['dev:vm'], 'vite --mode vm')
  } finally { for (const name of names) { if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name] } }
})
