import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Usa o Chromium pré-instalado do ambiente quando existir; senão, o do `npx playwright install`.
const preinstalled = '/opt/pw-browsers/chromium'
const executablePath = existsSync(preinstalled) ? preinstalled : undefined
const port = 4173

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { executablePath, args: ['--no-sandbox'] },
      },
    },
  ],
  webServer: {
    // Preview do build de produção (valida o que será publicado). Rode `yarn build` antes.
    command: `yarn preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
