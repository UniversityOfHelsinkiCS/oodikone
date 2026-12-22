import { defineConfig, devices } from '@playwright/experimental-ct-react'
import path from 'path'
import { fileURLToPath } from 'url'

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* The base directory, relative to the config file, for snapshot files created with toMatchSnapshot and toHaveScreenshot. */
  snapshotDir: './tests/__snapshots__',
  /* Maximum time one test can run for. */
  timeout: 10 * 1000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Enable parallel jobs in CI also */
  workers: process.env.CI ? 2 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [['list'], ['blob']] : [['list', { printSteps: true }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    testIdAttribute: 'data-cy',

    /* Port to use for Playwright component endpoint. */
    ctPort: 3100,

    /* Fix import from "@/xyz"*/
    ctViteConfig: {
      // Playwright CT bundles an older esbuild that does not recognize the ES2025 target in tsconfig.json.
      // Can be removed when Vite updates
      esbuild: { tsconfigRaw: { compilerOptions: { target: 'ES2024' } } },
      resolve: {
        alias: {
          '@': path.resolve(fileURLToPath(import.meta.url), '../src'),
        },
      },
    },
  },

  // Don't run unit tests with playwright
  testIgnore: '*.test.ts',

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
})
