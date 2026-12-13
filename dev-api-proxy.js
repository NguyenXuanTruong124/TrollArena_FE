const PUBLIC_API = 'https://api-capstone-mini.kaelvercula.me'

// Used by Vite's local development server only; production calls BE directly.
export function createDevApiProxy(env = {}) {
  return upstreamProxy(env.DEV_API_TARGET?.trim() || env.VITE_API_BASE_URL?.trim() || PUBLIC_API)
}

function upstreamProxy(origin, { preserveOrigin = false } = {}) {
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
        // Local BE validates the browser origin against FRONTEND_URL/CORS_ORIGINS.
        // Replacing localhost:5173 with the BE's own port incorrectly fails that check.
        if (!preserveOrigin) request.setHeader('Origin', target.origin)
      })
    },
  }
}

// Native BE owns authentication and /api/admin/server-manager alike.
// Keep one upstream so a local login can never be mixed with another BE's jobs.
export function createDevApiProxies(env = {}, { vmOnly = false, localOnly = false } = {}) {
  if (vmOnly && localOnly) throw new Error('Choose either local BE or VM BE mode')
  const proxy = vmOnly
    ? upstreamProxy(env.DEV_VM_API_TARGET?.trim() || PUBLIC_API)
    : localOnly
      ? upstreamProxy(env.DEV_LOCAL_API_TARGET?.trim() || 'http://127.0.0.1:3000', { preserveOrigin: true })
      : createDevApiProxy(env)
  return { '/api': proxy }
}
