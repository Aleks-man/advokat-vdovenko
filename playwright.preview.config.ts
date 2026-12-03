import { defineConfig } from '@playwright/test'
import baseConfig from './playwright.config'

export default defineConfig(baseConfig, {
  testDir: './tests/preview',
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: {
    command:
      'npm run build -w front && npm exec -w front -- vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
