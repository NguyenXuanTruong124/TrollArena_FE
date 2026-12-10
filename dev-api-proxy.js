const PUBLIC_API = 'https://api-capstone-mini.kaelvercula.me'

// Used by Vite's local development server only; production calls BE directly.
export function createDevApiProxy(env = {}) {
  return upstreamProxy(env.DEV_API_TARGET?.trim() || env.VITE_API_BASE_URL?.trim() || PUBLIC_API)
}

function upstreamProxy(origin) {
  const target = new URL(origin)
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password ||
      target.pathname !== '/' || target.search || target.hash) {
    throw new Error('API target must be an HTTP(S) origin, for example http://localhost:3000')
  }
  return {
    target: target.origin,
    changeOrigin: true,
    proxyTimeout: 600000,
    configure(proxy) {
      proxy.on('proxyReq', (request) => {
        // Browser requests remain same-origin with Vite. Upstream sees its own
        // origin rather than a changing localhost hostname/port; JWT checks remain.
        request.setHeader('Origin', target.origin)
      })
    },
  }
}

// Management always belongs to the VM, even when application APIs use a local BE.
// VM mode keeps login and management on the same BE/session, ignoring local overrides.
export function createDevApiProxies(env = {}, { vmOnly = false } = {}) {
  const vmTarget = env.DEV_VM_API_TARGET?.trim() || PUBLIC_API
  return {
    '/api/admin/server-manager': upstreamProxy(vmOnly
      ? vmTarget
      : env.DEV_SERVER_MANAGER_API_TARGET?.trim() || PUBLIC_API),
    '/api': vmOnly ? upstreamProxy(vmTarget) : createDevApiProxy(env),
  }
}
