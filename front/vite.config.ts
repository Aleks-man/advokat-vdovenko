import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { pageMetadataPlugin } from './build/pageMetadataPlugin'

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'SITE_URL')
  const deployedHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
  const siteUrl =
    process.env.SITE_URL ||
    env.SITE_URL ||
    (deployedHost
      ? 'https://' + deployedHost
      : command === 'serve'
        ? 'http://127.0.0.1:5173'
        : 'http://127.0.0.1:4173')
  const origin = new URL(siteUrl)
  if (!['http:', 'https:'].includes(origin.protocol))
    throw new Error('SITE_URL must be an HTTP(S) URL')
  return {
    plugins: [react(), pageMetadataPlugin(origin.origin)],
    define: { 'import.meta.env.VITE_SITE_ORIGIN': JSON.stringify(origin.origin) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  }
})
