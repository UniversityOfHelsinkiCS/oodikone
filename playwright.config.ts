import { defineConfig, devices } from '@playwright/test'

// oxlint-disable-next-line no-default-export
export default defineConfig({
  testDir: './e2e',
  globalSetup: process.env.CI === 'true' ? './e2e/support/globalSetup.ts' : undefined,
  testMatch: ['**/*.spec.ts'],
  testIgnore: ['**/support/**', '**/plugins/**'],

  // Fail the build on CI if you accidentally left test.only in the source code.
  forbidOnly: !!process.env.CI,

  timeout: 30_000,
  expect: { timeout: 10_000 },

  reporter: [['list', process.env.CI ? { printFailuresInline: true } : null]],

  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,

  use: {
    baseURL: process.env.CI ? 'http://localhost:1337' : process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    viewport: { width: 1920, height: 1080 },
    trace: 'on-first-retry',
    testIdAttribute: 'data-cy',

    actionTimeout: 15_000, // Limits how long a click can wait for the content to load
  },
  projects: [
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
})
