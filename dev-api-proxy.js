const PUBLIC_API = 'https://api-capstone-mini.kaelvercula.me'

// Used by Vite's local development server only; production calls BE directly.
export function createDevApiProxy(env = {}) {
  const target = new URL(env.DEV_API_TARGET?.trim() || env.VITE_API_BASE_URL?.trim() || PUBLIC_API)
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
