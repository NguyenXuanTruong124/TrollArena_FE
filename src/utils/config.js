const config = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    timeout: Number(import.meta.env.VITE_API_TIMEOUT) || 10000,
  },
  app: {
    name: import.meta.env.VITE_APP_NAME || 'TrollArena',
    version: import.meta.env.VITE_APP_VERSION || '1.0.0',
  },
}

export default config
