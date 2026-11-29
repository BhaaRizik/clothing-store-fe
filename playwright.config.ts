import { defineConfig, devices } from '@playwright/test'

// Port of the Vite dev server started for the tests; override with E2E_PORT if it is taken.
const PORT = Number(process.env.E2E_PORT ?? 4317)
const BASE_URL = `http://127.0.0.1:${PORT}`

/**
 * Browser E2E (Chromium). The backend is never required: specs mock every `**\/api/v1/**` request with
 * `page.route` (see `e2e/support/mockApi.ts`). Each spec runs at three viewport widths (360 / 768 / 1280).
 * The default browser locale is Hebrew, the store's default language; override per spec with `test.use({ locale })`.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    locale: 'he-IL',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'mobile-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 780 } } },
    { name: 'tablet-768', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } } },
    { name: 'desktop-1280', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
