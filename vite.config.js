import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import { createDevApiProxies } from './dev-api-proxy.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')

  return {
    plugins: [react()],
    resolve: {
      alias: {
        // @ trỏ vào src/ - dùng: import x from '@/utils/config'
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: Number(env.VITE_PORT) || 5173,
      open: true,
      proxy: createDevApiProxies(env, { vmOnly: mode === 'vm', localOnly: mode === 'local-be' }),
    },
  }
})
