import { defineConfig, devices } from '@playwright/test'

// Uses the installed Google Chrome. Set PW_CHANNEL=chromium to use Playwright's own browser instead.
export default defineConfig({
  testDir: 'e2e',
  timeout: 10_000,
  fullyParallel: true,
  workers: 3,
  use: { baseURL: 'http://localhost:4179' },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL ?? 'chrome' } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4179 --strictPort',
    url: 'http://localhost:4179',
    reuseExistingServer: false,
  },
})
